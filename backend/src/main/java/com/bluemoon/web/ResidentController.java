package com.bluemoon.web;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import com.bluemoon.security.AuthUser;
import com.bluemoon.service.AuditService;
import com.bluemoon.service.ViewService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ResidentController {
    private final HouseholdRepository householdRepository;
    private final ResidentRepository residentRepository;
    private final ResidentApartmentRelationRepository relationRepository;
    private final ResidentChangeRepository changeRepository;
    private final ResidenceRegistrationRepository registrationRepository;
    private final ApartmentRepository apartmentRepository;
    private final ApartmentStatusHistoryRepository historyRepository;
    private final UserAccountRepository userRepository;
    private final VehicleRegistrationRepository vehicleRegistrationRepository;
    private final CardAssignmentRepository assignmentRepository;
    private final AccessCardRepository cardRepository;
    private final ViewService viewService;
    private final AuditService auditService;

    public ResidentController(HouseholdRepository householdRepository, ResidentRepository residentRepository,
                              ResidentApartmentRelationRepository relationRepository,
                              ResidentChangeRepository changeRepository,
                              ResidenceRegistrationRepository registrationRepository,
                              ApartmentRepository apartmentRepository,
                              ApartmentStatusHistoryRepository historyRepository,
                              UserAccountRepository userRepository,
                              VehicleRegistrationRepository vehicleRegistrationRepository,
                              CardAssignmentRepository assignmentRepository,
                              AccessCardRepository cardRepository,
                              ViewService viewService, AuditService auditService) {
        this.householdRepository = householdRepository;
        this.residentRepository = residentRepository;
        this.relationRepository = relationRepository;
        this.changeRepository = changeRepository;
        this.registrationRepository = registrationRepository;
        this.apartmentRepository = apartmentRepository;
        this.historyRepository = historyRepository;
        this.userRepository = userRepository;
        this.vehicleRegistrationRepository = vehicleRegistrationRepository;
        this.assignmentRepository = assignmentRepository;
        this.cardRepository = cardRepository;
        this.viewService = viewService;
        this.auditService = auditService;
    }

    public record HouseholdRequest(Long apartmentId, String status) {
    }

    public record ResidentRequest(String fullName, Long householdId, LocalDate dob, String gender,
                                  String idNumber, String phone, String email, String relationshipToHead,
                                  String residenceType, String status) {
    }

    public record RelationRequest(Long residentId, Long apartmentId, String relationshipType,
                                  LocalDate startDate, LocalDate endDate) {
    }

    public record ChangeRequest(Long residentId, LocalDate changeDate, String changeType,
                                Long fromHouseholdId, Long toHouseholdId, String note) {
    }

    public record RegistrationRequest(Long residentId, String registrationType, LocalDate startDate,
                                      LocalDate endDate, String otherAddress, String reason) {
    }

    public record LinkUserRequest(Long userId) {
    }

    // ---------- Households ----------
    @GetMapping("/households")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public List<Map<String, Object>> households(@RequestParam(required = false) Long apartmentId) {
        List<Household> list = apartmentId == null
                ? householdRepository.findAllByOrderByIdDesc()
                : householdRepository.findByApartmentId(apartmentId);
        return list.stream().map(viewService::householdView).toList();
    }

    @PostMapping("/households")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> createHousehold(@AuthenticationPrincipal AuthUser user,
                                               @RequestBody HouseholdRequest req) {
        if (req.apartmentId() == null) {
            throw ApiException.badRequest("Vui lòng chọn căn hộ");
        }
        Apartment apartment = apartmentRepository.findById(req.apartmentId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy căn hộ"));
        if (householdRepository.findByApartmentIdAndStatus(apartment.id, "ACTIVE").isPresent()) {
            throw ApiException.conflict("Căn hộ đã có hộ đang hoạt động");
        }
        Household h = new Household();
        h.householdCode = "H-" + apartment.apartmentCode;
        h.apartmentId = apartment.id;
        h.status = req.status() == null ? "ACTIVE" : req.status();
        householdRepository.save(h);
        auditService.log(user.id(), "Tạo hộ gia đình", "HOUSEHOLD", h.id, "Tạo hộ " + h.householdCode);
        return viewService.householdView(h);
    }

    @PutMapping("/households/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> updateHousehold(@AuthenticationPrincipal AuthUser user,
                                               @PathVariable Long id, @RequestBody HouseholdRequest req) {
        Household h = householdRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy hộ"));
        if ("CLOSED".equals(req.status()) && !"CLOSED".equals(h.status)) {
            return closeHousehold(user, id);
        }
        if ("ACTIVE".equals(req.status()) && "CLOSED".equals(h.status)) {
            throw ApiException.badRequest("Không thể mở lại hộ đã đóng. Hãy tạo hộ mới cho căn hộ.");
        }
        h.updatedAt = LocalDateTime.now();
        householdRepository.save(h);
        auditService.log(user.id(), "Cập nhật hộ gia đình", "HOUSEHOLD", h.id, "Cập nhật " + h.householdCode);
        return viewService.householdView(h);
    }

    @PatchMapping("/households/{id}/close")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> closeHousehold(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        Household h = householdRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy hộ"));
        if ("CLOSED".equals(h.status)) {
            throw ApiException.badRequest("Hộ gia đình đã đóng");
        }
        LocalDate today = LocalDate.now();
        for (Resident r : residentRepository.findByHouseholdId(h.id)) {
            if ("ACTIVE".equals(r.status)) {
                moveOutResident(r, user.id(), today, "Đóng hộ " + h.householdCode);
            }
        }
        endApartmentOperations(h.apartmentId, user.id());
        h.status = "CLOSED";
        h.updatedAt = LocalDateTime.now();
        householdRepository.save(h);
        releaseApartment(h.apartmentId, user.id(), "Hộ " + h.householdCode + " đã đóng");
        auditService.log(user.id(), "Đóng hộ gia đình", "HOUSEHOLD", h.id, "Đóng hộ " + h.householdCode);
        return viewService.householdView(h);
    }

    // ---------- Residents ----------
    @GetMapping("/residents")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public List<Map<String, Object>> residents(@RequestParam(required = false) Long householdId,
                                               @RequestParam(required = false) String search) {
        List<Resident> list = householdId == null
                ? residentRepository.findAllByOrderByFullNameAsc()
                : residentRepository.findByHouseholdId(householdId);
        return list.stream()
                .filter(r -> search == null || search.isBlank()
                        || r.fullName.toLowerCase().contains(search.toLowerCase())
                        || r.residentCode.toLowerCase().contains(search.toLowerCase()))
                .map(viewService::residentView).toList();
    }

    @GetMapping("/residents/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public Map<String, Object> resident(@PathVariable Long id) {
        Resident r = residentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy cư dân"));
        return viewService.residentView(r);
    }

    @PostMapping("/residents")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> createResident(@AuthenticationPrincipal AuthUser user,
                                              @RequestBody ResidentRequest req) {
        if (req.fullName() == null || req.fullName().isBlank()) {
            throw ApiException.badRequest("Vui lòng nhập họ tên cư dân");
        }
        Household household = null;
        if (req.householdId() != null) {
            household = householdRepository.findById(req.householdId())
                    .orElseThrow(() -> ApiException.notFound("Không tìm thấy hộ"));
        }
        if ("HEAD".equals(req.relationshipToHead()) && household != null) {
            boolean hasHead = residentRepository.findByHouseholdId(household.id).stream()
                    .anyMatch(r -> "HEAD".equals(r.relationshipToHead) && "ACTIVE".equals(r.status));
            if (hasHead) {
                throw ApiException.conflict("Hộ đã có chủ hộ đang hoạt động");
            }
        }
        Resident r = new Resident();
        r.residentCode = "R-" + String.format("%05d", residentRepository.count() + 1);
        r.householdId = req.householdId();
        r.fullName = req.fullName().trim();
        r.dob = req.dob();
        r.gender = req.gender();
        r.idNumber = blankToNull(req.idNumber());
        r.phone = req.phone();
        r.email = req.email();
        r.relationshipToHead = req.relationshipToHead() == null ? "OTHER" : req.relationshipToHead();
        r.residenceType = req.residenceType() == null ? "PERMANENT" : req.residenceType();
        r.status = req.status() == null ? "ACTIVE" : req.status();
        residentRepository.save(r);
        if (household != null) {
            markOccupied(household.apartmentId, user.id());
        }
        auditService.log(user.id(), "Tạo cư dân", "RESIDENT", r.id, "Tạo cư dân " + r.fullName);
        return viewService.residentView(r);
    }

    @PutMapping("/residents/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> updateResident(@AuthenticationPrincipal AuthUser user,
                                              @PathVariable Long id, @RequestBody ResidentRequest req) {
        Resident r = residentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy cư dân"));
        if (req.fullName() != null && !req.fullName().isBlank()) r.fullName = req.fullName().trim();
        if (req.householdId() != null) r.householdId = req.householdId();
        if (req.dob() != null) r.dob = req.dob();
        if (req.gender() != null) r.gender = req.gender();
        if (req.idNumber() != null) r.idNumber = blankToNull(req.idNumber());
        if (req.phone() != null) r.phone = req.phone();
        if (req.email() != null) r.email = req.email();
        if (req.relationshipToHead() != null) r.relationshipToHead = req.relationshipToHead();
        if (req.residenceType() != null) r.residenceType = req.residenceType();
        if (req.status() != null) r.status = req.status();
        r.updatedAt = LocalDateTime.now();
        residentRepository.save(r);
        auditService.log(user.id(), "Cập nhật cư dân", "RESIDENT", r.id, "Cập nhật " + r.fullName);
        return viewService.residentView(r);
    }

    @PatchMapping("/residents/{id}/move-out")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> moveOut(@AuthenticationPrincipal AuthUser user,
                                       @PathVariable Long id, @RequestBody ChangeRequest req) {
        Resident r = residentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy cư dân"));
        Long oldHousehold = r.householdId;
        if (oldHousehold != null && "HEAD".equals(r.relationshipToHead)) {
            boolean others = residentRepository.findByHouseholdId(oldHousehold).stream()
                    .anyMatch(x -> !x.id.equals(r.id) && "ACTIVE".equals(x.status));
            if (others) {
                throw ApiException.badRequest("Hãy chuyển chủ hộ cho thành viên khác trước khi cho chủ hộ chuyển đi");
            }
        }
        LocalDate date = req.changeDate() == null ? LocalDate.now() : req.changeDate();
        moveOutResident(r, user.id(), date, req.note());
        if (oldHousehold != null) {
            boolean remaining = residentRepository.findByHouseholdId(oldHousehold).stream()
                    .anyMatch(x -> "ACTIVE".equals(x.status));
            if (!remaining) {
                householdRepository.findById(oldHousehold).ifPresent(h -> {
                    if ("ACTIVE".equals(h.status)) {
                        endApartmentOperations(h.apartmentId, user.id());
                        h.status = "CLOSED";
                        h.updatedAt = LocalDateTime.now();
                        householdRepository.save(h);
                        releaseApartment(h.apartmentId, user.id(), "Hộ " + h.householdCode + " không còn cư dân");
                    }
                });
            }
        }
        auditService.log(user.id(), "Cư dân chuyển đi", "RESIDENT", r.id, r.fullName + " đã chuyển đi");
        return viewService.residentView(r);
    }

    @PatchMapping("/residents/{id}/user")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> linkUser(@AuthenticationPrincipal AuthUser user,
                                        @PathVariable Long id, @RequestBody LinkUserRequest req) {
        Resident r = residentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy cư dân"));
        if (req.userId() != null) {
            userRepository.findById(req.userId())
                    .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản"));
        }
        r.userId = req.userId();
        r.updatedAt = LocalDateTime.now();
        residentRepository.save(r);
        auditService.log(user.id(), "Liên kết tài khoản cư dân", "RESIDENT", r.id,
                "Liên kết tài khoản cho " + r.fullName);
        return viewService.residentView(r);
    }

    // ---------- Relations ----------
    @GetMapping("/resident-relations")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public List<Map<String, Object>> relations(@RequestParam(required = false) Long residentId,
                                               @RequestParam(required = false) Long apartmentId) {
        List<ResidentApartmentRelation> list;
        if (residentId != null) list = relationRepository.findByResidentIdOrderByIdDesc(residentId);
        else if (apartmentId != null) list = relationRepository.findByApartmentId(apartmentId);
        else list = relationRepository.findAllByOrderByIdDesc();
        return list.stream().map(viewService::relationView).toList();
    }

    @PostMapping("/resident-relations")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> createRelation(@AuthenticationPrincipal AuthUser user,
                                              @RequestBody RelationRequest req) {
        if (req.residentId() == null || req.apartmentId() == null || req.relationshipType() == null) {
            throw ApiException.badRequest("Vui lòng chọn cư dân, căn hộ và loại quan hệ");
        }
        residentRepository.findById(req.residentId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy cư dân"));
        apartmentRepository.findById(req.apartmentId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy căn hộ"));
        ResidentApartmentRelation rel = new ResidentApartmentRelation();
        rel.residentId = req.residentId();
        rel.apartmentId = req.apartmentId();
        rel.relationshipType = req.relationshipType();
        rel.startDate = req.startDate() == null ? LocalDate.now() : req.startDate();
        rel.endDate = req.endDate();
        rel.status = "ACTIVE";
        relationRepository.save(rel);
        auditService.log(user.id(), "Thêm quan hệ cư dân - căn hộ", "RELATION", rel.id,
                req.relationshipType() + " căn hộ " + req.apartmentId());
        return viewService.relationView(rel);
    }

    @PatchMapping("/resident-relations/{id}/end")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> endRelation(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        ResidentApartmentRelation rel = relationRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy quan hệ"));
        rel.status = "ENDED";
        rel.endDate = LocalDate.now();
        rel.updatedAt = LocalDateTime.now();
        relationRepository.save(rel);
        auditService.log(user.id(), "Kết thúc quan hệ cư dân - căn hộ", "RELATION", rel.id, "Đã kết thúc");
        return viewService.relationView(rel);
    }

    // ---------- Changes ----------
    @GetMapping("/resident-changes")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public List<Map<String, Object>> changes(@RequestParam(required = false) Long residentId) {
        List<ResidentChange> list = residentId == null
                ? changeRepository.findAllByOrderByChangeDateDesc()
                : changeRepository.findByResidentIdOrderByChangeDateDesc(residentId);
        return list.stream().map(viewService::changeView).toList();
    }

    @PostMapping("/resident-changes")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> createChange(@AuthenticationPrincipal AuthUser user,
                                            @RequestBody ChangeRequest req) {
        if (req.residentId() == null || req.changeType() == null) {
            throw ApiException.badRequest("Vui lòng chọn cư dân và loại biến động");
        }
        residentRepository.findById(req.residentId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy cư dân"));
        ResidentChange c = new ResidentChange();
        c.residentId = req.residentId();
        c.changeDate = req.changeDate() == null ? LocalDate.now() : req.changeDate();
        c.changeType = req.changeType();
        c.fromHouseholdId = req.fromHouseholdId();
        c.toHouseholdId = req.toHouseholdId();
        c.note = req.note();
        c.recordedBy = user.id();
        changeRepository.save(c);
        auditService.log(user.id(), "Ghi nhận biến động cư dân", "RESIDENT_CHANGE", c.id, req.changeType());
        return viewService.changeView(c);
    }

    // ---------- Residence registrations ----------
    @GetMapping("/residence-registrations")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public List<Map<String, Object>> registrations(@RequestParam(required = false) Long residentId) {
        List<ResidenceRegistration> list = residentId == null
                ? registrationRepository.findAllByOrderByStartDateDesc()
                : registrationRepository.findByResidentIdOrderByStartDateDesc(residentId);
        return list.stream().map(viewService::registrationView).toList();
    }

    @PostMapping("/residence-registrations")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> createRegistration(@AuthenticationPrincipal AuthUser user,
                                                  @RequestBody RegistrationRequest req) {
        if (req.residentId() == null || req.registrationType() == null
                || req.startDate() == null || req.otherAddress() == null || req.otherAddress().isBlank()) {
            throw ApiException.badRequest("Vui lòng nhập đủ thông tin đăng ký");
        }
        residentRepository.findById(req.residentId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy cư dân"));
        if (req.endDate() != null && req.endDate().isBefore(req.startDate())) {
            throw ApiException.badRequest("Ngày kết thúc phải sau ngày bắt đầu");
        }
        ResidenceRegistration g = new ResidenceRegistration();
        g.residentId = req.residentId();
        g.registrationType = req.registrationType();
        g.startDate = req.startDate();
        g.endDate = req.endDate();
        g.otherAddress = req.otherAddress().trim();
        g.reason = req.reason();
        g.recordedBy = user.id();
        registrationRepository.save(g);
        auditService.log(user.id(), "Đăng ký tạm trú/tạm vắng", "RESIDENCE_REGISTRATION", g.id,
                req.registrationType());
        return viewService.registrationView(g);
    }

    private void moveOutResident(Resident r, Long actorId, LocalDate date, String note) {
        Long oldHousehold = r.householdId;
        endResidentOperations(r.id, actorId, date);
        r.householdId = null;
        r.status = "MOVED_OUT";
        r.updatedAt = LocalDateTime.now();
        residentRepository.save(r);
        if (oldHousehold != null) {
            ResidentChange change = new ResidentChange();
            change.residentId = r.id;
            change.changeDate = date;
            change.changeType = "MOVE_OUT";
            change.fromHouseholdId = oldHousehold;
            change.note = note;
            change.recordedBy = actorId;
            changeRepository.save(change);
        }
    }

    private void endResidentOperations(Long residentId, Long actorId, LocalDate date) {
        for (VehicleRegistration reg : vehicleRegistrationRepository.findByResidentIdAndStatusIn(
                residentId, List.of("PENDING", "ACTIVE"))) {
            endVehicleRegistration(reg, actorId, date);
        }
        for (CardAssignment assignment : assignmentRepository.findByResidentId(residentId)) {
            if (assignment.endedAt == null) endCardAssignment(assignment, actorId);
        }
        for (ResidentApartmentRelation relation : relationRepository.findByResidentIdAndStatus(
                residentId, "ACTIVE")) {
            relation.status = "ENDED";
            relation.endDate = date;
            relation.updatedAt = LocalDateTime.now();
            relationRepository.save(relation);
        }
    }

    private void endApartmentOperations(Long apartmentId, Long actorId) {
        LocalDate today = LocalDate.now();
        for (VehicleRegistration reg : vehicleRegistrationRepository.findByApartmentIdAndStatusIn(
                apartmentId, List.of("PENDING", "ACTIVE"))) {
            endVehicleRegistration(reg, actorId, today);
        }
        for (CardAssignment assignment : assignmentRepository.findByApartmentId(apartmentId)) {
            if (assignment.endedAt == null) endCardAssignment(assignment, actorId);
        }
    }

    private void endVehicleRegistration(VehicleRegistration reg, Long actorId, LocalDate date) {
        reg.status = "ENDED";
        reg.endDate = date;
        if (reg.approvedBy == null) {
            reg.approvedBy = actorId;
            reg.approvedAt = LocalDateTime.now();
        }
        reg.updatedAt = LocalDateTime.now();
        vehicleRegistrationRepository.save(reg);
        assignmentRepository.findFirstByVehicleRegistrationIdAndEndedAtIsNull(reg.id)
                .ifPresent(a -> endCardAssignment(a, actorId));
    }

    private void endCardAssignment(CardAssignment assignment, Long actorId) {
        assignment.endedAt = LocalDateTime.now();
        assignment.endReason = "CANCELLED";
        assignment.endedBy = actorId;
        assignment.updatedAt = LocalDateTime.now();
        assignmentRepository.save(assignment);
        cardRepository.findById(assignment.cardId).ifPresent(card -> {
            card.status = "AVAILABLE";
            card.updatedAt = LocalDateTime.now();
            cardRepository.save(card);
        });
    }

    private void releaseApartment(Long apartmentId, Long actorId, String reason) {
        apartmentRepository.findById(apartmentId).ifPresent(a -> {
            if ("OCCUPIED".equals(a.status)) {
                ApartmentStatusHistory history = new ApartmentStatusHistory();
                history.apartmentId = a.id;
                history.oldStatus = a.status;
                history.newStatus = "VACANT";
                history.reason = reason;
                history.changedBy = actorId;
                historyRepository.save(history);
                a.status = "VACANT";
                a.updatedAt = LocalDateTime.now();
                apartmentRepository.save(a);
            }
        });
    }

    private void markOccupied(Long apartmentId, Long actorId) {
        apartmentRepository.findById(apartmentId).ifPresent(a -> {
            if ("VACANT".equals(a.status)) {
                ApartmentStatusHistory h = new ApartmentStatusHistory();
                h.apartmentId = a.id;
                h.oldStatus = a.status;
                h.newStatus = "OCCUPIED";
                h.reason = "Có cư dân đăng ký";
                h.changedBy = actorId;
                historyRepository.save(h);
                a.status = "OCCUPIED";
                a.updatedAt = LocalDateTime.now();
                apartmentRepository.save(a);
            }
        });
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
