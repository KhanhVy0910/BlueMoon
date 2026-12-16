package com.bluemoon.web;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import com.bluemoon.security.AuthUser;
import com.bluemoon.service.AuditService;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api")
@PreAuthorize("hasRole('ADMIN')")
public class DataImportController {
    private final BuildingRepository buildingRepository;
    private final FloorRepository floorRepository;
    private final ApartmentRepository apartmentRepository;
    private final ResidentRepository residentRepository;
    private final HouseholdRepository householdRepository;
    private final VehicleRepository vehicleRepository;
    private final VehicleRegistrationRepository vehicleRegistrationRepository;
    private final AccessCardRepository accessCardRepository;
    private final CardAssignmentRepository cardAssignmentRepository;
    private final AuditService auditService;

    public DataImportController(BuildingRepository buildingRepository, FloorRepository floorRepository,
                                ApartmentRepository apartmentRepository, ResidentRepository residentRepository,
                                HouseholdRepository householdRepository,
                                VehicleRepository vehicleRepository,
                                VehicleRegistrationRepository vehicleRegistrationRepository,
                                AccessCardRepository accessCardRepository,
                                CardAssignmentRepository cardAssignmentRepository,
                                AuditService auditService) {
        this.buildingRepository = buildingRepository;
        this.floorRepository = floorRepository;
        this.apartmentRepository = apartmentRepository;
        this.residentRepository = residentRepository;
        this.householdRepository = householdRepository;
        this.vehicleRepository = vehicleRepository;
        this.vehicleRegistrationRepository = vehicleRegistrationRepository;
        this.accessCardRepository = accessCardRepository;
        this.cardAssignmentRepository = cardAssignmentRepository;
        this.auditService = auditService;
    }

    private static final String[] BUILDING_HEADERS = {"code", "name", "note", "status"};
    private static final String[] APARTMENT_HEADERS = {"floorNumber", "apartmentCode", "area", "apartmentType", "status", "note"};
    private static final String[] RESIDENT_BUILDING_HEADERS = {"residentCode", "fullName", "idNumber", "dob", "gender", "phone", "email",
            "relationshipToHead", "residenceType", "floorNumber", "apartmentCode"};
    private static final String[] RESIDENT_HEADERS = {"residentCode", "fullName", "idNumber", "dob", "gender", "phone", "email",
            "relationshipToHead", "residenceType", "buildingCode", "floorNumber", "apartmentCode"};
    private static final String[] METER_READING_HEADERS = {"buildingCode", "floorNumber", "apartmentCode", "meterType", "endReading", "readingDate", "note"};
    private static final String[] VEHICLE_HEADERS = {"licensePlate", "vehicleType", "brand", "color", "buildingCode", "floorNumber", "apartmentCode", "residentCode", "note"};
    private static final String[] CARD_HEADERS = {"cardCode", "cardType", "status", "buildingCode", "floorNumber", "apartmentCode", "licensePlate", "usageType", "note"};

    @GetMapping("/import/template")
    public ResponseEntity<byte[]> template(@RequestParam String type) {
        Map<String, String[]> sheets = new LinkedHashMap<>();
        String filename;
        if ("building".equals(type)) {
            sheets.put("ToaNha", BUILDING_HEADERS);
            sheets.put("CanHo", APARTMENT_HEADERS);
            sheets.put("CuDan", RESIDENT_BUILDING_HEADERS);
            filename = "mau-nhap-toa-nha.xlsx";
        } else if ("meter-readings".equals(type)) {
            sheets.put("ChiSo", METER_READING_HEADERS);
            filename = "mau-nhap-chi-so.xlsx";
        } else if ("vehicles".equals(type)) {
            sheets.put("PhuongTien", VEHICLE_HEADERS);
            filename = "mau-nhap-phuong-tien.xlsx";
        } else if ("access-cards".equals(type)) {
            sheets.put("The", CARD_HEADERS);
            filename = "mau-nhap-the.xlsx";
        } else {
            sheets.put("CuDan", RESIDENT_HEADERS);
            filename = "mau-nhap-cu-dan.xlsx";
        }
        byte[] bytes = buildTemplate(sheets);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=" + filename)
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(bytes);
    }

    @PostMapping("/import/building")
    @Transactional
    public Map<String, Object> importBuilding(@AuthenticationPrincipal AuthUser user,
                                              @RequestParam("file") MultipartFile file) {
        Map<String, List<Map<String, String>>> sheets = readSheets(file);
        List<Map<String, String>> buildingRows = sheets.get("ToaNha");
        if (buildingRows == null || buildingRows.isEmpty()) {
            throw ApiException.badRequest("File Excel cần có sheet ToaNha với dòng đầu tiên chứa mã và tên tòa nhà");
        }
        List<String> errors = new ArrayList<>();
        Map<String, String> buildingRow = buildingRows.get(0);
        String code = trim(buildingRow.get("code"));
        String name = trim(buildingRow.get("name"));
        if (code.isBlank() || name.isBlank()) {
            throw ApiException.badRequest("Sheet ToaNha thiếu mã (code) hoặc tên (name)");
        }
        Building building = buildingRepository.findByCode(code).orElse(null);
        boolean buildingCreated = building == null;
        if (building == null) {
            building = new Building();
            building.code = code;
            building.name = name;
            building.status = trim(buildingRow.get("status")).isBlank() ? "ACTIVE" : trim(buildingRow.get("status"));
            building.note = blankToNull(trim(buildingRow.get("note")));
            buildingRepository.save(building);
        } else {
            building.name = name;
            if (buildingRow.get("note") != null) building.note = blankToNull(trim(buildingRow.get("note")));
            if (!trim(buildingRow.get("status")).isBlank()) building.status = trim(buildingRow.get("status"));
            building.updatedAt = LocalDateTime.now();
            buildingRepository.save(building);
        }

        int apartmentsCreated = 0;
        int apartmentsUpdated = 0;
        List<Map<String, String>> apartmentRows = sheets.getOrDefault("CanHo", List.of());
        int line = 1;
        for (Map<String, String> row : apartmentRows) {
            line++;
            String apartmentCode = trim(row.get("apartmentCode"));
            Integer floorNumber = parseInt(trim(row.get("floorNumber")));
            BigDecimal area = parseDecimal(trim(row.get("area")));
            if (apartmentCode.isBlank() || floorNumber == null || area == null || area.signum() <= 0) {
                errors.add("CanHo dòng " + line + ": thiếu mã căn hộ, số tầng hoặc diện tích không hợp lệ");
                continue;
            }
            Floor floor = floorRepository.findByBuildingIdAndFloorNumber(building.id, floorNumber).orElse(null);
            if (floor == null) {
                floor = new Floor();
                floor.buildingId = building.id;
                floor.floorNumber = floorNumber;
                floor.status = "ACTIVE";
                floor.updatedAt = LocalDateTime.now();
                floorRepository.save(floor);
            }
            Apartment apartment = apartmentRepository.findByApartmentCode(apartmentCode).orElse(null);
            boolean isNew = apartment == null;
            if (apartment != null) {
                Floor existingFloor = floorRepository.findById(apartment.floorId).orElse(null);
                if (existingFloor == null || !building.id.equals(existingFloor.buildingId)) {
                    errors.add("CanHo dòng " + line + ": căn hộ " + apartmentCode + " đã thuộc tòa nhà khác");
                    continue;
                }
            } else {
                apartment = new Apartment();
                apartment.apartmentCode = apartmentCode;
            }
            apartment.floorId = floor.id;
            apartment.area = area;
            apartment.apartmentType = trim(row.get("apartmentType")).isBlank() ? "STUDIO" : trim(row.get("apartmentType"));
            String status = trim(row.get("status"));
            apartment.status = status.isBlank() ? "VACANT" : status.toUpperCase();
            if (row.get("note") != null) apartment.note = blankToNull(trim(row.get("note")));
            apartment.updatedAt = LocalDateTime.now();
            apartmentRepository.save(apartment);
            if (isNew) apartmentsCreated++;
            else apartmentsUpdated++;
        }

        int residentsCreated = 0;
        int residentsUpdated = 0;
        List<Map<String, String>> residentRows = sheets.getOrDefault("CuDan", List.of());
        line = 1;
        for (Map<String, String> row : residentRows) {
            line++;
            if (row.values().stream().allMatch(value -> value == null || value.isBlank())) continue;
            String apartmentCode = trim(row.get("apartmentCode"));
            Integer floorNumber = parseInt(trim(row.get("floorNumber")));
            Apartment apartment = apartmentRepository.findByApartmentCode(apartmentCode).orElse(null);
            if (apartment == null) {
                errors.add("CuDan dòng " + line + ": căn hộ " + apartmentCode + " chưa có trong mặt bằng");
                continue;
            }
            Floor floor = floorRepository.findById(apartment.floorId).orElse(null);
            if (floor == null || !building.id.equals(floor.buildingId)) {
                errors.add("CuDan dòng " + line + ": căn hộ " + apartmentCode + " không thuộc tòa " + code);
                continue;
            }
            if (floorNumber != null && !floorNumber.equals(floor.floorNumber)) {
                errors.add("CuDan dòng " + line + ": căn hộ " + apartmentCode + " không thuộc tầng " + floorNumber);
                continue;
            }
            int result = upsertResident(row, apartment, "CuDan", line, errors);
            if (result == 1) residentsCreated++;
            else if (result == 2) residentsUpdated++;
        }

        auditService.log(user.id(), "Nhập Excel tòa nhà", "BUILDING", building.id,
                "Tòa " + code + ": " + apartmentsCreated + " căn mới, " + residentsCreated + " cư dân mới");
        return Common.map("buildingCode", code, "buildingCreated", buildingCreated,
                "apartmentsCreated", apartmentsCreated, "apartmentsUpdated", apartmentsUpdated,
                "residentsCreated", residentsCreated, "residentsUpdated", residentsUpdated,
                "created", apartmentsCreated + residentsCreated,
                "updated", apartmentsUpdated + residentsUpdated,
                "errors", errors, "total", apartmentRows.size() + residentRows.size());
    }

    @PostMapping("/import/residents")
    @Transactional
    public Map<String, Object> importResidents(@AuthenticationPrincipal AuthUser user,
                                               @RequestParam("file") MultipartFile file) {
        Map<String, List<Map<String, String>>> sheets = readSheets(file);
        List<Map<String, String>> rows = sheets.get("CuDan");
        if (rows == null) rows = sheets.values().stream().findFirst().orElse(List.of());
        int created = 0;
        int updated = 0;
        List<String> errors = new ArrayList<>();
        int line = 1;
        for (Map<String, String> row : rows) {
            line++;
            if (row.values().stream().allMatch(value -> value == null || value.isBlank())) continue;
            String buildingCode = trim(row.get("buildingCode"));
            String apartmentCode = trim(row.get("apartmentCode"));
            Integer floorNumber = parseInt(trim(row.get("floorNumber")));
            if (buildingCode.isBlank() || apartmentCode.isBlank() || floorNumber == null) {
                errors.add("Dòng " + line + ": cần có buildingCode, floorNumber và apartmentCode");
                continue;
            }
            Building building = buildingRepository.findByCode(buildingCode).orElse(null);
            if (building == null) {
                errors.add("Dòng " + line + ": tòa nhà " + buildingCode + " chưa có trong mặt bằng");
                continue;
            }
            Apartment apartment = apartmentRepository.findByApartmentCode(apartmentCode).orElse(null);
            if (apartment == null) {
                errors.add("Dòng " + line + ": căn hộ " + apartmentCode + " chưa có trong mặt bằng");
                continue;
            }
            Floor floor = floorRepository.findById(apartment.floorId).orElse(null);
            if (floor == null || !building.id.equals(floor.buildingId)) {
                errors.add("Dòng " + line + ": căn hộ " + apartmentCode + " không thuộc tòa " + buildingCode);
                continue;
            }
            if (!floorNumber.equals(floor.floorNumber)) {
                errors.add("Dòng " + line + ": căn hộ " + apartmentCode + " không thuộc tầng " + floorNumber);
                continue;
            }
            int result = upsertResident(row, apartment, "Dòng", line, errors);
            if (result == 1) created++;
            else if (result == 2) updated++;
        }
        auditService.log(user.id(), "Nhập Excel cư dân", "RESIDENT", null,
                "Nhập " + created + " mới, " + updated + " cập nhật, " + errors.size() + " lỗi");
        return Common.map("created", created, "updated", updated, "errors", errors, "total", rows.size());
    }

    @PostMapping("/import/vehicles")
    @Transactional
    public Map<String, Object> importVehicles(@AuthenticationPrincipal AuthUser user,
                                              @RequestParam("file") MultipartFile file,
                                              @RequestParam(defaultValue = "false") boolean overwrite) {
        Map<String, List<Map<String, String>>> sheets = readSheets(file);
        List<Map<String, String>> rows = sheets.get("PhuongTien");
        if (rows == null) rows = sheets.values().stream().findFirst().orElse(List.of());
        int created = 0;
        int updated = 0;
        int skipped = 0;
        int total = 0;
        List<String> errors = new ArrayList<>();
        int line = 1;
        for (Map<String, String> row : rows) {
            line++;
            if (row.values().stream().allMatch(value -> value == null || value.isBlank())) continue;
            total++;
            String plate = trim(row.get("licensePlate")).toUpperCase();
            String vehicleType = trim(row.get("vehicleType")).toUpperCase();
            if (plate.isBlank() || vehicleType.isBlank()) {
                errors.add("Dòng " + line + ": thiếu licensePlate hoặc vehicleType");
                continue;
            }
            if (!List.of("MOTORBIKE", "CAR", "ELECTRIC_MOTORBIKE", "ELECTRIC_BICYCLE").contains(vehicleType)) {
                errors.add("Dòng " + line + ": loại xe không hợp lệ (" + vehicleType + ")");
                continue;
            }
            String buildingCode = trim(row.get("buildingCode"));
            Integer floorNumber = parseInt(trim(row.get("floorNumber")));
            String apartmentCode = trim(row.get("apartmentCode"));
            if (buildingCode.isBlank() || floorNumber == null || apartmentCode.isBlank()) {
                errors.add("Dòng " + line + ": cần có buildingCode, floorNumber và apartmentCode");
                continue;
            }
            Apartment apartment = findApartment(buildingCode, floorNumber, apartmentCode, "Dòng", line, errors);
            if (apartment == null) continue;
            Resident owner = resolveImportOwner(row, apartment, "Dòng", line, errors);
            if (owner == null) continue;
            Vehicle existing = vehicleRepository.findByLicensePlateIgnoreCase(plate).orElse(null);
            if (existing != null && !overwrite) {
                skipped++;
                continue;
            }
            VehicleRegistration registration = existing == null ? null
                    : vehicleRegistrationRepository.findFirstByVehicleIdAndStatusIn(existing.id, List.of("ACTIVE", "PENDING")).orElse(null);
            if (existing != null && registration != null && "ACTIVE".equals(registration.status)
                    && !apartment.id.equals(registration.apartmentId)
                    && cardAssignmentRepository.findFirstByVehicleRegistrationIdAndEndedAtIsNull(registration.id).isPresent()) {
                errors.add("Dòng " + line + ": xe " + plate + " đang có thẻ gửi xe, cần thu hồi thẻ trước khi đổi căn hộ");
                continue;
            }
            boolean isNew = existing == null;
            Vehicle vehicle = existing == null ? new Vehicle() : existing;
            vehicle.licensePlate = plate;
            vehicle.vehicleType = vehicleType;
            vehicle.brand = blankToNull(trim(row.get("brand")));
            vehicle.color = blankToNull(trim(row.get("color")));
            vehicle.updatedAt = LocalDateTime.now();
            vehicleRepository.save(vehicle);
            if (registration == null) {
                VehicleRegistration newRegistration = new VehicleRegistration();
                newRegistration.vehicleId = vehicle.id;
                newRegistration.residentId = owner.id;
                newRegistration.apartmentId = apartment.id;
                newRegistration.startDate = LocalDate.now();
                newRegistration.status = "ACTIVE";
                newRegistration.createdBy = user.id();
                newRegistration.approvedBy = user.id();
                newRegistration.approvedAt = LocalDateTime.now();
                newRegistration.note = blankToNull(trim(row.get("note")));
                vehicleRegistrationRepository.save(newRegistration);
            } else {
                registration.apartmentId = apartment.id;
                registration.residentId = owner.id;
                if ("PENDING".equals(registration.status)) {
                    registration.status = "ACTIVE";
                    registration.approvedBy = user.id();
                    registration.approvedAt = LocalDateTime.now();
                }
                registration.rejectionReason = null;
                registration.updatedAt = LocalDateTime.now();
                vehicleRegistrationRepository.save(registration);
            }
            if (isNew) created++;
            else updated++;
        }
        auditService.log(user.id(), "Nhập Excel phương tiện", "VEHICLE", null,
                "Nhập " + created + " mới, " + updated + " cập nhật, " + skipped + " bỏ qua, " + errors.size() + " lỗi");
        return Common.map("created", created, "updated", updated, "skipped", skipped,
                "errors", errors, "total", total);
    }

    @PostMapping("/import/access-cards")
    @Transactional
    public Map<String, Object> importAccessCards(@AuthenticationPrincipal AuthUser user,
                                                 @RequestParam("file") MultipartFile file,
                                                 @RequestParam(defaultValue = "false") boolean overwrite) {
        Map<String, List<Map<String, String>>> sheets = readSheets(file);
        List<Map<String, String>> rows = sheets.get("The");
        if (rows == null) rows = sheets.values().stream().findFirst().orElse(List.of());
        int created = 0;
        int updated = 0;
        int skipped = 0;
        int assigned = 0;
        int total = 0;
        List<String> errors = new ArrayList<>();
        int line = 1;
        for (Map<String, String> row : rows) {
            line++;
            if (row.values().stream().allMatch(value -> value == null || value.isBlank())) continue;
            total++;
            String cardCode = trim(row.get("cardCode"));
            if (cardCode.isBlank()) {
                errors.add("Dòng " + line + ": thiếu cardCode");
                continue;
            }
            String cardType = normalizeImportCardType(trim(row.get("cardType")));
            if (cardType == null) {
                errors.add("Dòng " + line + ": cardType không hợp lệ (" + trim(row.get("cardType")) + ")");
                continue;
            }
            AccessCard existing = accessCardRepository.findByCardCodeIgnoreCase(cardCode).orElse(null);
            if (existing != null && !overwrite) {
                skipped++;
                continue;
            }
            CardAssignment activeAssignment = existing == null ? null
                    : cardAssignmentRepository.findFirstByCardIdAndEndedAtIsNull(existing.id).orElse(null);
            String buildingCode = trim(row.get("buildingCode"));
            Integer floorNumber = parseInt(trim(row.get("floorNumber")));
            String apartmentCode = trim(row.get("apartmentCode"));
            boolean hasAssignment = !apartmentCode.isBlank();
            if (hasAssignment && existing != null && activeAssignment != null) {
                errors.add("Dòng " + line + ": thẻ " + cardCode + " đang được phân, cần thu hồi thẻ trước khi phân lại");
                continue;
            }
            if (existing != null && activeAssignment != null) {
                boolean oldVehicle = "PARKING".equals(activeAssignment.usageType) || "MULTI_PURPOSE".equals(activeAssignment.usageType);
                if (oldVehicle != "VEHICLE".equals(cardType)) {
                    errors.add("Dòng " + line + ": không thể đổi loại thẻ " + cardCode + " khi đang được sử dụng");
                    continue;
                }
            }
            Apartment apartment = null;
            Resident resident = null;
            VehicleRegistration registration = null;
            String usageType = null;
            if (hasAssignment) {
                if (buildingCode.isBlank() || floorNumber == null) {
                    errors.add("Dòng " + line + ": cần có buildingCode và floorNumber khi phân thẻ");
                    continue;
                }
                apartment = findApartment(buildingCode, floorNumber, apartmentCode, "Dòng", line, errors);
                if (apartment == null) continue;
                if ("VEHICLE".equals(cardType)) {
                    usageType = trim(row.get("usageType")).isBlank() ? "PARKING" : trim(row.get("usageType")).toUpperCase();
                    if (!List.of("PARKING", "MULTI_PURPOSE").contains(usageType)) {
                        errors.add("Dòng " + line + ": usageType không hợp lệ cho thẻ xe");
                        continue;
                    }
                    String licensePlate = trim(row.get("licensePlate")).toUpperCase();
                    if (licensePlate.isBlank()) {
                        errors.add("Dòng " + line + ": thiếu licensePlate cho thẻ gửi xe");
                        continue;
                    }
                    Vehicle vehicle = vehicleRepository.findByLicensePlateIgnoreCase(licensePlate).orElse(null);
                    if (vehicle == null) {
                        errors.add("Dòng " + line + ": xe " + licensePlate + " chưa có trong trang Phương tiện");
                        continue;
                    }
                    registration = vehicleRegistrationRepository
                            .findFirstByVehicleIdAndStatusIn(vehicle.id, List.of("ACTIVE")).orElse(null);
                    if (registration == null) {
                        errors.add("Dòng " + line + ": xe " + licensePlate + " chưa được duyệt hoặc không còn hiệu lực");
                        continue;
                    }
                    if (!apartment.id.equals(registration.apartmentId)) {
                        errors.add("Dòng " + line + ": xe " + licensePlate + " không thuộc căn hộ " + apartmentCode);
                        continue;
                    }
                    if (cardAssignmentRepository.findFirstByVehicleRegistrationIdAndEndedAtIsNull(registration.id).isPresent()) {
                        errors.add("Dòng " + line + ": xe " + licensePlate + " đã có thẻ gửi xe");
                        continue;
                    }
                    int vehicleLimit = vehicleRegistrationRepository.findByApartmentIdAndStatus(apartment.id, "ACTIVE").size();
                    long used = activeCardCount(apartment.id, true);
                    if (used >= vehicleLimit) {
                        errors.add("Dòng " + line + ": căn hộ " + apartmentCode + " đã dùng hết thẻ gửi xe (" + used + "/" + vehicleLimit + ")");
                        continue;
                    }
                    resident = residentRepository.findById(registration.residentId).orElse(null);
                    if (resident == null) {
                        errors.add("Dòng " + line + ": không tìm thấy cư dân của xe " + licensePlate);
                        continue;
                    }
                } else {
                    usageType = "ELEVATOR";
                    resident = primaryResident(apartment);
                    if (resident == null) {
                        errors.add("Dòng " + line + ": căn hộ " + apartmentCode + " chưa có cư dân để cấp thẻ thang máy");
                        continue;
                    }
                    int limit = elevatorLimit(apartment);
                    long used = activeCardCount(apartment.id, false);
                    if (used >= limit) {
                        errors.add("Dòng " + line + ": căn hộ " + apartmentCode + " đã dùng hết thẻ thang máy (" + used + "/" + limit + ")");
                        continue;
                    }
                }
            }
            String statusText = trim(row.get("status")).toUpperCase();
            if (!statusText.isBlank() && !List.of("AVAILABLE", "ACTIVE", "BLOCKED", "LOST", "RETIRED").contains(statusText)) {
                errors.add("Dòng " + line + ": trạng thái thẻ không hợp lệ (" + statusText + ")");
                continue;
            }
            boolean isNew = existing == null;
            AccessCard card = existing == null ? new AccessCard() : existing;
            card.cardCode = isNew ? cardCode : card.cardCode;
            card.cardType = cardType;
            if (hasAssignment) {
                card.status = "ACTIVE";
            } else if ("ACTIVE".equals(card.status)) {
                // keep current active state when no assignment info is provided
            } else if (!statusText.isBlank()) {
                card.status = statusText;
            } else if (isNew) {
                card.status = "AVAILABLE";
            }
            if (row.get("note") != null) card.note = blankToNull(trim(row.get("note")));
            card.updatedAt = LocalDateTime.now();
            accessCardRepository.save(card);
            if (hasAssignment) {
                CardAssignment assignment = new CardAssignment();
                assignment.cardId = card.id;
                assignment.residentId = resident.id;
                assignment.apartmentId = apartment.id;
                assignment.usageType = usageType;
                assignment.vehicleRegistrationId = registration == null ? null : registration.id;
                assignment.issuedBy = user.id();
                assignment.note = blankToNull(trim(row.get("note")));
                assignment.fulfillmentStatus = "PENDING_PHYSICAL";
                cardAssignmentRepository.save(assignment);
                assigned++;
            }
            if (isNew) created++;
            else updated++;
        }
        auditService.log(user.id(), "Nhập Excel thẻ", "ACCESS_CARD", null,
                "Nhập " + created + " mới, " + updated + " cập nhật, " + assigned + " phân thẻ, "
                        + skipped + " bỏ qua, " + errors.size() + " lỗi");
        return Common.map("created", created, "updated", updated, "assigned", assigned,
                "skipped", skipped, "errors", errors, "total", total);
    }

    private Apartment findApartment(String buildingCode, Integer floorNumber, String apartmentCode,
                                    String source, int line, List<String> errors) {
        Building building = buildingRepository.findByCode(buildingCode).orElse(null);
        if (building == null) {
            errors.add(source + " dòng " + line + ": tòa nhà " + buildingCode + " chưa có trong mặt bằng");
            return null;
        }
        Apartment apartment = apartmentRepository.findByApartmentCode(apartmentCode).orElse(null);
        if (apartment == null) {
            errors.add(source + " dòng " + line + ": căn hộ " + apartmentCode + " chưa có trong mặt bằng");
            return null;
        }
        Floor floor = floorRepository.findById(apartment.floorId).orElse(null);
        if (floor == null || !building.id.equals(floor.buildingId)) {
            errors.add(source + " dòng " + line + ": căn hộ " + apartmentCode + " không thuộc tòa " + buildingCode);
            return null;
        }
        if (!floorNumber.equals(floor.floorNumber)) {
            errors.add(source + " dòng " + line + ": căn hộ " + apartmentCode + " không thuộc tầng " + floorNumber);
            return null;
        }
        return apartment;
    }

    private Resident resolveImportOwner(Map<String, String> row, Apartment apartment,
                                        String source, int line, List<String> errors) {
        String residentCode = trim(row.get("residentCode"));
        if (!residentCode.isBlank()) {
            Resident resident = residentRepository.findByResidentCode(residentCode).orElse(null);
            if (resident == null) {
                errors.add(source + " dòng " + line + ": không tìm thấy cư dân " + residentCode);
                return null;
            }
            Household household = resident.householdId == null ? null
                    : householdRepository.findById(resident.householdId).orElse(null);
            if (household == null || !apartment.id.equals(household.apartmentId)) {
                errors.add(source + " dòng " + line + ": cư dân " + residentCode + " không thuộc căn hộ " + apartment.apartmentCode);
                return null;
            }
            return resident;
        }
        Resident primary = primaryResident(apartment);
        if (primary == null) {
            errors.add(source + " dòng " + line + ": căn hộ " + apartment.apartmentCode + " chưa có cư dân để gắn xe");
        }
        return primary;
    }

    private Resident primaryResident(Apartment apartment) {
        Household household = householdRepository.findByApartmentIdAndStatus(apartment.id, "ACTIVE").orElse(null);
        if (household == null) return null;
        List<Resident> members = residentRepository.findByHouseholdId(household.id);
        for (Resident member : members) {
            if ("HEAD".equals(member.relationshipToHead)) return member;
        }
        for (Resident member : members) {
            if ("ACTIVE".equals(member.status)) return member;
        }
        return members.isEmpty() ? null : members.get(0);
    }

    private int elevatorLimit(Apartment apartment) {
        Household household = householdRepository.findByApartmentIdAndStatus(apartment.id, "ACTIVE").orElse(null);
        if (household == null) return 0;
        return (int) residentRepository.findByHouseholdId(household.id).stream()
                .filter(resident -> "ACTIVE".equals(resident.status) || "HEAD".equals(resident.relationshipToHead))
                .map(resident -> resident.id)
                .distinct()
                .count();
    }

    private long activeCardCount(Long apartmentId, boolean vehicleCard) {
        return cardAssignmentRepository.findByApartmentId(apartmentId).stream()
                .filter(assignment -> assignment.endedAt == null)
                .filter(assignment -> {
                    AccessCard card = accessCardRepository.findById(assignment.cardId).orElse(null);
                    boolean cardIsVehicle = card != null
                            ? "VEHICLE".equals(card.cardType)
                            : ("PARKING".equals(assignment.usageType) || "MULTI_PURPOSE".equals(assignment.usageType));
                    return cardIsVehicle == vehicleCard;
                })
                .count();
    }

    private String normalizeImportCardType(String value) {
        String v = value == null ? "" : value.trim().toLowerCase();
        if (v.equals("vehicle") || v.equals("the xe") || v.equals("thẻ xe") || v.equals("parking")) return "VEHICLE";
        if (v.equals("elevator") || v.equals("the thang may") || v.equals("thẻ thang máy") || v.equals("thang may")) return "ELEVATOR";
        if (v.isBlank()) return "ELEVATOR";
        return null;
    }

    private int upsertResident(Map<String, String> row, Apartment apartment, String source, int line, List<String> errors) {
        String code = trim(row.get("residentCode"));
        String fullName = trim(row.get("fullName"));
        if (code.isBlank() || fullName.isBlank()) {
            errors.add(source + " dòng " + line + ": thiếu residentCode hoặc fullName");
            return 0;
        }
        String idNumber = trim(row.get("idNumber"));
        Resident resident = residentRepository.findByResidentCode(code).orElse(null);
        if (resident == null && !idNumber.isBlank()) {
            resident = residentRepository.findByIdNumber(idNumber).orElse(null);
        }
        boolean isNew = resident == null;
        if (resident == null) {
            resident = new Resident();
            resident.residentCode = code;
        }
        if (!idNumber.isBlank() && resident.idNumber != null && !resident.idNumber.equals(idNumber)
                && residentRepository.existsByIdNumber(idNumber)) {
            errors.add(source + " dòng " + line + ": số CCCD " + idNumber + " đã tồn tại ở hồ sơ khác");
            return 0;
        }
        String relationship = normalizeRelationship(trim(row.get("relationshipToHead")));
        final Long currentResidentId = resident.id;
        if ("HEAD".equals(relationship)) {
            Optional<Household> activeHousehold = householdRepository.findByApartmentIdAndStatus(apartment.id, "ACTIVE");
            if (activeHousehold.isPresent()) {
                long otherHeads = residentRepository.findByHouseholdId(activeHousehold.get().id).stream()
                        .filter(r -> "HEAD".equals(r.relationshipToHead) && "ACTIVE".equals(r.status))
                        .filter(r -> !java.util.Objects.equals(r.id, currentResidentId))
                        .count();
                if (otherHeads > 0) {
                    errors.add(source + " dòng " + line + ": căn hộ " + apartment.apartmentCode + " đã có chủ hộ");
                    return 0;
                }
            }
        }
        Household household = ensureActiveHousehold(apartment);
        resident.householdId = household.id;
        resident.fullName = fullName;
        if (!idNumber.isBlank()) resident.idNumber = idNumber;
        resident.phone = blankToNull(trim(row.get("phone")));
        resident.email = blankToNull(trim(row.get("email")));
        resident.dob = parseDate(trim(row.get("dob")));
        resident.gender = mapGender(trim(row.get("gender")));
        resident.relationshipToHead = relationship;
        resident.residenceType = normalizeResidenceType(trim(row.get("residenceType")));
        resident.status = "ACTIVE";
        resident.updatedAt = LocalDateTime.now();
        residentRepository.save(resident);
        return isNew ? 1 : 2;
    }

    private Household ensureActiveHousehold(Apartment apartment) {
        Optional<Household> active = householdRepository.findByApartmentIdAndStatus(apartment.id, "ACTIVE");
        if (active.isPresent()) return active.get();
        String base = "H-" + apartment.apartmentCode;
        String code = base;
        int suffix = 2;
        while (householdRepository.findByHouseholdCode(code).isPresent()) {
            code = base + "-" + suffix;
            suffix++;
        }
        Household household = new Household();
        household.householdCode = code;
        household.apartmentId = apartment.id;
        household.status = "ACTIVE";
        household.updatedAt = LocalDateTime.now();
        householdRepository.save(household);
        return household;
    }

    private byte[] buildTemplate(Map<String, String[]> sheets) {
        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            for (Map.Entry<String, String[]> entry : sheets.entrySet()) {
                Sheet sheet = workbook.createSheet(entry.getKey());
                Row header = sheet.createRow(0);
                String[] headers = entry.getValue();
                for (int i = 0; i < headers.length; i++) {
                    header.createCell(i).setCellValue(headers[i]);
                    sheet.setColumnWidth(i, Math.min(42, Math.max(14, headers[i].length() + 8)) * 256);
                }
            }
            workbook.write(out);
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Không tạo được file mẫu", e);
        }
    }

    private Map<String, List<Map<String, String>>> readSheets(MultipartFile file) {
        Map<String, List<Map<String, String>>> sheets = new LinkedHashMap<>();
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("Vui lòng chọn file dữ liệu");
        }
        String filename = file.getOriginalFilename() == null ? "" : file.getOriginalFilename().toLowerCase();
        try {
            if (filename.endsWith(".csv")) {
                sheets.put("", parseCsv(new String(file.getBytes(), StandardCharsets.UTF_8)));
                return sheets;
            }
            try (InputStream in = file.getInputStream(); Workbook workbook = WorkbookFactory.create(in)) {
                DataFormatter formatter = new DataFormatter();
                for (int s = 0; s < workbook.getNumberOfSheets(); s++) {
                    Sheet sheet = workbook.getSheetAt(s);
                    List<Map<String, String>> rows = new ArrayList<>();
                    Row header = sheet.getRow(sheet.getFirstRowNum());
                    if (header == null) {
                        sheets.put(workbook.getSheetName(s), rows);
                        continue;
                    }
                    List<String> names = new ArrayList<>();
                    List<Integer> indexes = new ArrayList<>();
                    for (Cell cell : header) {
                        String name = cellValue(cell, formatter).trim();
                        if (!name.isBlank()) {
                            names.add(name);
                            indexes.add(cell.getColumnIndex());
                        }
                    }
                    for (int r = sheet.getFirstRowNum() + 1; r <= sheet.getLastRowNum(); r++) {
                        Row row = sheet.getRow(r);
                        if (row == null) continue;
                        Map<String, String> data = new LinkedHashMap<>();
                        boolean hasValue = false;
                        for (int i = 0; i < names.size(); i++) {
                            String value = cellValue(row.getCell(indexes.get(i)), formatter).trim();
                            data.put(names.get(i), value);
                            if (!value.isBlank()) hasValue = true;
                        }
                        if (hasValue) rows.add(data);
                    }
                    sheets.put(workbook.getSheetName(s), rows);
                }
                return sheets;
            }
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            throw ApiException.badRequest("Không đọc được file Excel/CSV: " + e.getMessage());
        }
    }

    private String cellValue(Cell cell, DataFormatter formatter) {
        if (cell == null) return "";
        try {
            if (DateUtil.isCellDateFormatted(cell)) {
                return cell.getLocalDateTimeCellValue().toLocalDate().toString();
            }
        } catch (Exception ignored) {
            // fall through
        }
        return formatter.formatCellValue(cell);
    }

    private List<Map<String, String>> parseCsv(String content) {
        List<Map<String, String>> rows = new ArrayList<>();
        if (content.startsWith("\uFEFF")) content = content.substring(1);
        String[] lines = content.replace("\r\n", "\n").replace('\r', '\n').split("\n");
        if (lines.length < 2) return rows;
        List<String> headers = splitCsv(lines[0]);
        for (int line = 1; line < lines.length; line++) {
            if (lines[line].isBlank()) continue;
            List<String> cells = splitCsv(lines[line]);
            Map<String, String> row = new LinkedHashMap<>();
            for (int i = 0; i < headers.size(); i++) {
                String name = headers.get(i).trim();
                if (name.isBlank()) continue;
                row.put(name, i < cells.size() ? cells.get(i).trim() : "");
            }
            rows.add(row);
        }
        return rows;
    }

    private List<String> splitCsv(String line) {
        List<String> cells = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean inQuotes = false;
        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);
            if (c == '"') {
                if (inQuotes && i + 1 < line.length() && line.charAt(i + 1) == '"') {
                    current.append('"');
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (c == ',' && !inQuotes) {
                cells.add(current.toString());
                current.setLength(0);
            } else {
                current.append(c);
            }
        }
        cells.add(current.toString());
        return cells;
    }

    private String mapGender(String value) {
        String v = value == null ? "" : value.trim().toLowerCase();
        if (v.equals("nam") || v.equals("male") || v.equals("m")) return "MALE";
        if (v.equals("nữ") || v.equals("nu") || v.equals("female") || v.equals("f")) return "FEMALE";
        return null;
    }

    private String normalizeRelationship(String value) {
        String v = value == null ? "" : value.trim().toLowerCase();
        if (v.equals("head") || v.equals("chủ hộ") || v.equals("chu ho")) return "HEAD";
        if (v.equals("spouse") || v.equals("vợ/chồng") || v.equals("vo/chong")) return "SPOUSE";
        if (v.equals("child") || v.equals("con")) return "CHILD";
        if (v.equals("parent") || v.equals("cha/mẹ") || v.equals("cha/me")) return "PARENT";
        if (v.equals("sibling") || v.equals("anh/chị/em") || v.equals("anh/chi/em")) return "SIBLING";
        return "OTHER";
    }

    private String normalizeResidenceType(String value) {
        String v = value == null ? "" : value.trim().toLowerCase();
        if (v.equals("tạm trú") || v.equals("tam tru") || v.equals("temporary")) return "TEMPORARY";
        return "PERMANENT";
    }

    private LocalDate parseDate(String value) {
        if (value == null || value.isBlank()) return null;
        String v = value.trim();
        List<DateTimeFormatter> formats = List.of(
                DateTimeFormatter.ISO_LOCAL_DATE,
                DateTimeFormatter.ofPattern("dd/MM/yyyy"),
                DateTimeFormatter.ofPattern("d/M/yyyy"),
                DateTimeFormatter.ofPattern("dd-MM-yyyy"),
                DateTimeFormatter.ofPattern("yyyy/MM/dd"));
        for (DateTimeFormatter formatter : formats) {
            try {
                return LocalDate.parse(v, formatter);
            } catch (Exception ignored) {
                // try next
            }
        }
        return null;
    }

    private String trim(String value) {
        return value == null ? "" : value.trim();
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private Integer parseInt(String value) {
        try {
            return Integer.parseInt(value.trim());
        } catch (Exception e) {
            return null;
        }
    }

    private BigDecimal parseDecimal(String value) {
        try {
            return new BigDecimal(value.trim());
        } catch (Exception e) {
            return null;
        }
    }
}
