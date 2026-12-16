package com.bluemoon.web;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import com.bluemoon.security.AuthUser;
import com.bluemoon.service.AuditService;
import com.bluemoon.service.ViewService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
@PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
public class FinanceController {
    private final FeeTypeRepository feeTypeRepository;
    private final BillingPeriodRepository periodRepository;
    private final MeterRepository meterRepository;
    private final MeterReadingRepository readingRepository;
    private final ApartmentRepository apartmentRepository;
    private final FloorRepository floorRepository;
    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final ViewService viewService;
    private final AuditService auditService;

    public FinanceController(FeeTypeRepository feeTypeRepository, BillingPeriodRepository periodRepository,
                             MeterRepository meterRepository, MeterReadingRepository readingRepository,
                             ApartmentRepository apartmentRepository, FloorRepository floorRepository,
                             InvoiceRepository invoiceRepository,
                             PaymentRepository paymentRepository, ViewService viewService,
                             AuditService auditService) {
        this.floorRepository = floorRepository;
        this.feeTypeRepository = feeTypeRepository;
        this.periodRepository = periodRepository;
        this.meterRepository = meterRepository;
        this.readingRepository = readingRepository;
        this.apartmentRepository = apartmentRepository;
        this.invoiceRepository = invoiceRepository;
        this.paymentRepository = paymentRepository;
        this.viewService = viewService;
        this.auditService = auditService;
    }

    public record FeeTypeRequest(String code, String name, String category, String calculationMethod,
                                 String dataSource, String meterType, String vehicleType, String unit,
                                 BigDecimal defaultUnitPrice, String description, Boolean isActive) {
    }

    public record PeriodRequest(String code, String name, LocalDate startDate, LocalDate endDate,
                                LocalDate dueDate, String status, String note) {
    }

    public record MeterRequest(String meterCode, Long apartmentId, String meterType,
                               BigDecimal initialReading, LocalDate installedDate, String note, String status) {
    }

    public record ReadingRequest(Long meterId, Long billingPeriodId, BigDecimal startReading,
                                 BigDecimal endReading, LocalDate readingDate, String note) {
    }

    public record RejectRequest(String reason) {
    }

    // ---------- Fee types ----------
    @GetMapping("/fee-types")
    public List<Map<String, Object>> feeTypes() {
        return feeTypeRepository.findAllByOrderByCodeAsc().stream().map(viewService::feeTypeView).toList();
    }

    @PostMapping("/fee-types")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public Map<String, Object> createFeeType(@AuthenticationPrincipal AuthUser user, @RequestBody FeeTypeRequest req) {
        validateFeeType(req);
        if (feeTypeRepository.existsByCodeIgnoreCase(req.code())) {
            throw ApiException.conflict("Mã loại phí đã tồn tại");
        }
        FeeType f = new FeeType();
        applyFeeType(f, req);
        feeTypeRepository.save(f);
        auditService.log(user.id(), "Tạo loại phí", "FEE_TYPE", f.id, "Tạo phí " + f.code);
        return viewService.feeTypeView(f);
    }

    @PutMapping("/fee-types/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public Map<String, Object> updateFeeType(@AuthenticationPrincipal AuthUser user,
                                             @PathVariable Long id, @RequestBody FeeTypeRequest req) {
        FeeType f = feeTypeRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy loại phí"));
        if (req.code() != null && !req.code().isBlank()
                && !req.code().equalsIgnoreCase(f.code) && feeTypeRepository.existsByCodeIgnoreCase(req.code())) {
            throw ApiException.conflict("Mã loại phí đã tồn tại");
        }
        applyFeeType(f, req);
        f.updatedAt = LocalDateTime.now();
        feeTypeRepository.save(f);
        auditService.log(user.id(), "Cập nhật loại phí", "FEE_TYPE", f.id, "Cập nhật phí " + f.code);
        return viewService.feeTypeView(f);
    }

    @PatchMapping("/fee-types/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public Map<String, Object> feeTypeStatus(@AuthenticationPrincipal AuthUser user,
                                             @PathVariable Long id, @RequestBody Map<String, Object> body) {
        FeeType f = feeTypeRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy loại phí"));
        f.isActive = Boolean.TRUE.equals(body.get("isActive"));
        f.updatedAt = LocalDateTime.now();
        feeTypeRepository.save(f);
        return viewService.feeTypeView(f);
    }

    private void applyFeeType(FeeType f, FeeTypeRequest req) {
        if (req.code() != null && !req.code().isBlank()) f.code = req.code().trim().toUpperCase();
        if (req.name() != null && !req.name().isBlank()) f.name = req.name().trim();
        if (req.category() != null) f.category = req.category();
        if (req.calculationMethod() != null) f.calculationMethod = req.calculationMethod();
        if (req.dataSource() != null) f.dataSource = req.dataSource();
        f.meterType = req.meterType();
        f.vehicleType = req.vehicleType();
        f.unit = req.unit();
        f.defaultUnitPrice = req.defaultUnitPrice();
        if (req.description() != null) f.description = req.description();
        if (req.isActive() != null) f.isActive = req.isActive();
    }

    private void validateFeeType(FeeTypeRequest req) {
        if (req.code() == null || req.code().isBlank() || req.name() == null || req.name().isBlank()
                || req.calculationMethod() == null || req.dataSource() == null) {
            throw ApiException.badRequest("Vui lòng nhập đủ mã, tên, cách tính và nguồn dữ liệu");
        }
        boolean freeAmount = "FREE_AMOUNT".equals(req.calculationMethod());
        if (!freeAmount && req.defaultUnitPrice() == null) {
            throw ApiException.badRequest("Vui lòng nhập đơn giá");
        }
        if ("METER".equals(req.dataSource())
                && !("ELECTRICITY".equals(req.meterType()) || "WATER".equals(req.meterType()))) {
            throw ApiException.badRequest("Loại phí theo công tơ cần chọn loại công tơ điện hoặc nước");
        }
        if ("VEHICLE".equals(req.dataSource()) && req.vehicleType() == null) {
            throw ApiException.badRequest("Loại phí theo phương tiện cần chọn loại xe");
        }
    }

    // ---------- Billing periods ----------
    @GetMapping("/billing-periods")
    public List<Map<String, Object>> periods() {
        return periodRepository.findAllByOrderByStartDateDesc().stream().map(viewService::periodView).toList();
    }

    @PostMapping("/billing-periods")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> createPeriod(@AuthenticationPrincipal AuthUser user, @RequestBody PeriodRequest req) {
        if (req.code() == null || req.code().isBlank() || req.name() == null || req.name().isBlank()
                || req.startDate() == null || req.endDate() == null || req.dueDate() == null) {
            throw ApiException.badRequest("Vui lòng nhập đủ mã, tên và các mốc thời gian của kỳ");
        }
        if (periodRepository.existsByCodeIgnoreCase(req.code())) {
            throw ApiException.conflict("Mã kỳ đã tồn tại");
        }
        if (req.endDate().isBefore(req.startDate()) || req.dueDate().isBefore(req.startDate())) {
            throw ApiException.badRequest("Mốc thời gian của kỳ không hợp lệ");
        }
        BillingPeriod p = new BillingPeriod();
        p.code = req.code().trim();
        p.name = req.name().trim();
        p.startDate = req.startDate();
        p.endDate = req.endDate();
        p.dueDate = req.dueDate();
        p.status = req.status() == null ? "DRAFT" : req.status();
        p.note = req.note();
        p.createdBy = user.id();
        periodRepository.save(p);
        auditService.log(user.id(), "Tạo kỳ thanh toán", "BILLING_PERIOD", p.id, "Tạo kỳ " + p.code);
        return viewService.periodView(p);
    }

    @PutMapping("/billing-periods/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> updatePeriod(@AuthenticationPrincipal AuthUser user,
                                            @PathVariable Long id, @RequestBody PeriodRequest req) {
        BillingPeriod p = periodRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy kỳ thanh toán"));
        if (req.name() != null && !req.name().isBlank()) p.name = req.name().trim();
        if (req.startDate() != null) p.startDate = req.startDate();
        if (req.endDate() != null) p.endDate = req.endDate();
        if (req.dueDate() != null) p.dueDate = req.dueDate();
        if (req.status() != null) applyPeriodStatus(p, req.status());
        if (req.note() != null) p.note = req.note();
        p.updatedAt = LocalDateTime.now();
        periodRepository.save(p);
        auditService.log(user.id(), "Cập nhật kỳ thanh toán", "BILLING_PERIOD", p.id, "Cập nhật " + p.code);
        return viewService.periodView(p);
    }

    @PatchMapping("/billing-periods/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> periodStatus(@AuthenticationPrincipal AuthUser user,
                                            @PathVariable Long id, @RequestBody Map<String, Object> body) {
        BillingPeriod p = periodRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy kỳ thanh toán"));
        applyPeriodStatus(p, String.valueOf(body.get("status")));
        p.updatedAt = LocalDateTime.now();
        periodRepository.save(p);
        auditService.log(user.id(), "Đổi trạng thái kỳ", "BILLING_PERIOD", p.id, "Trạng thái: " + p.status);
        return viewService.periodView(p);
    }

    private void applyPeriodStatus(BillingPeriod p, String status) {
        if (status == null || !List.of("DRAFT", "OPEN", "CLOSED").contains(status)) {
            throw ApiException.badRequest("Trạng thái kỳ thanh toán không hợp lệ");
        }
        if ("CLOSED".equals(status) && !"CLOSED".equals(p.status)) {
            long pending = readingRepository.countByBillingPeriodIdAndStatus(p.id, "PENDING");
            if (pending > 0) {
                throw ApiException.badRequest("Còn " + pending + " chỉ số điện nước chờ duyệt, không thể đóng kỳ");
            }
        }
        p.status = status;
    }

    private void ensurePeriodOpen(BillingPeriod period) {
        if ("CLOSED".equals(period.status)) {
            throw ApiException.badRequest("Kỳ " + period.name + " đã đóng. Mở lại kỳ trước khi thay đổi.");
        }
    }

    // ---------- Meters ----------
    @GetMapping("/meters")
    public List<Map<String, Object>> meters(@RequestParam(required = false) Long apartmentId,
                                            @RequestParam(required = false) Long buildingId,
                                            @RequestParam(required = false) Long floorId) {
        List<Meter> list = apartmentId == null
                ? meterRepository.findAllByOrderByMeterCodeAsc()
                : meterRepository.findByApartmentId(apartmentId);
        Set<Long> scope = scopeApartmentIds(buildingId, floorId, apartmentId);
        return list.stream()
                .filter(m -> scope == null || scope.contains(m.apartmentId))
                .map(viewService::meterView).toList();
    }

    private Set<Long> scopeApartmentIds(Long buildingId, Long floorId, Long apartmentId) {
        if (buildingId == null && floorId == null && apartmentId == null) return null;
        if (apartmentId != null) {
            Set<Long> one = new HashSet<>();
            one.add(apartmentId);
            return one;
        }
        List<Long> floorIds;
        if (floorId != null) {
            floorIds = List.of(floorId);
        } else {
            floorIds = floorRepository.findByBuildingIdOrderByFloorNumberAsc(buildingId)
                    .stream().map(f -> f.id).toList();
        }
        if (floorIds.isEmpty()) return new HashSet<>();
        return apartmentRepository.findByFloorIdIn(floorIds).stream()
                .map(a -> a.id).collect(Collectors.toSet());
    }

    @PostMapping("/meters")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> createMeter(@AuthenticationPrincipal AuthUser user, @RequestBody MeterRequest req) {
        if (req.apartmentId() == null || req.meterType() == null) {
            throw ApiException.badRequest("Vui lòng chọn căn hộ và loại công tơ");
        }
        apartmentRepository.findById(req.apartmentId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy căn hộ"));
        if (meterRepository.findFirstByApartmentIdAndMeterTypeAndStatus(
                req.apartmentId(), req.meterType(), "ACTIVE").isPresent()) {
            throw ApiException.conflict("Căn hộ đã có công tơ loại này đang hoạt động");
        }
        Meter m = new Meter();
        m.meterCode = req.meterCode() == null || req.meterCode().isBlank()
                ? req.meterType().substring(0, 1) + "-" + req.apartmentId() + "-" + System.currentTimeMillis() % 100000
                : req.meterCode().trim();
        m.apartmentId = req.apartmentId();
        m.meterType = req.meterType();
        m.initialReading = req.initialReading() == null ? BigDecimal.ZERO : req.initialReading();
        m.installedDate = req.installedDate();
        m.note = req.note();
        m.status = req.status() == null ? "ACTIVE" : req.status();
        meterRepository.save(m);
        auditService.log(user.id(), "Tạo công tơ", "METER", m.id, "Tạo công tơ " + m.meterCode);
        return viewService.meterView(m);
    }

    @PutMapping("/meters/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> updateMeter(@AuthenticationPrincipal AuthUser user,
                                           @PathVariable Long id, @RequestBody MeterRequest req) {
        Meter m = meterRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy công tơ"));
        if (req.initialReading() != null) m.initialReading = req.initialReading();
        if (req.installedDate() != null) m.installedDate = req.installedDate();
        if (req.note() != null) m.note = req.note();
        if (req.status() != null) m.status = req.status();
        m.updatedAt = LocalDateTime.now();
        meterRepository.save(m);
        auditService.log(user.id(), "Cập nhật công tơ", "METER", m.id, "Cập nhật " + m.meterCode);
        return viewService.meterView(m);
    }

    // ---------- Meter readings ----------
    @GetMapping("/meter-readings")
    public List<Map<String, Object>> readings(@RequestParam(required = false) Long billingPeriodId,
                                              @RequestParam(required = false) Long apartmentId,
                                              @RequestParam(required = false) Long buildingId,
                                              @RequestParam(required = false) Long floorId,
                                              @RequestParam(required = false) Long meterId,
                                              @RequestParam(required = false) String status) {
        List<MeterReading> list;
        if (billingPeriodId != null) {
            list = readingRepository.findByBillingPeriodIdOrderByMeterIdAsc(billingPeriodId);
        } else {
            list = readingRepository.findAllByOrderByReadingDateDesc();
        }
        Set<Long> scope = scopeApartmentIds(buildingId, floorId, apartmentId);
        return list.stream()
                .filter(r -> meterId == null || meterId.equals(r.meterId))
                .filter(r -> scope == null || scope.contains(
                        meterRepository.findById(r.meterId).map(m -> m.apartmentId).orElse(null)))
                .filter(r -> status == null || status.isBlank() || status.equals(r.status))
                .map(viewService::meterReadingView).toList();
    }

    @GetMapping("/meter-readings/previous")
    public Map<String, Object> previousReading(@RequestParam Long meterId) {
        MeterReading last = readingRepository.findTopByMeterIdOrderByReadingDateDesc(meterId).orElse(null);
        if (last != null) {
            return Common.map("previous", last.endReading);
        }
        Meter meter = meterRepository.findById(meterId).orElse(null);
        return Common.map("previous", meter == null ? BigDecimal.ZERO : meter.initialReading);
    }

    @PostMapping("/meter-readings")
    public Map<String, Object> createReading(@AuthenticationPrincipal AuthUser user, @RequestBody ReadingRequest req) {
        if (req.meterId() == null || req.billingPeriodId() == null
                || req.startReading() == null || req.endReading() == null) {
            throw ApiException.badRequest("Vui lòng nhập đủ thông tin chỉ số");
        }
        meterRepository.findById(req.meterId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy công tơ"));
        BillingPeriod period = periodRepository.findById(req.billingPeriodId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy kỳ thanh toán"));
        ensurePeriodOpen(period);
        if (req.endReading().compareTo(req.startReading) < 0) {
            throw ApiException.badRequest("Chỉ số cuối phải lớn hơn hoặc bằng chỉ số đầu");
        }
        MeterReading r = readingRepository
                .findByMeterIdAndBillingPeriodId(req.meterId(), req.billingPeriodId).orElse(null);
        String action = "Ghi chỉ số công tơ";
        if (r != null) {
            if (!"REJECTED".equals(r.status)) {
                throw ApiException.conflict("Công tơ đã có chỉ số trong kỳ này");
            }
            action = "Ghi lại chỉ số công tơ bị từ chối";
            r.verifiedBy = null;
            r.verifiedAt = null;
            r.rejectionReason = null;
        } else {
            r = new MeterReading();
            r.meterId = req.meterId();
            r.billingPeriodId = req.billingPeriodId();
        }
        r.startReading = req.startReading();
        r.endReading = req.endReading();
        r.consumption = req.endReading().subtract(req.startReading).setScale(2, RoundingMode.HALF_UP);
        r.readingDate = req.readingDate() == null ? LocalDate.now() : req.readingDate();
        r.status = "PENDING";
        r.recordedBy = user.id();
        r.note = req.note();
        r.updatedAt = LocalDateTime.now();
        readingRepository.save(r);
        auditService.log(user.id(), action, "METER_READING", r.id, action + " " + r.meterId);
        return viewService.meterReadingView(r);
    }

    @PutMapping("/meter-readings/{id}")
    public Map<String, Object> updateReading(@AuthenticationPrincipal AuthUser user,
                                             @PathVariable Long id, @RequestBody ReadingRequest req) {
        MeterReading r = readingRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy chỉ số"));
        if (!"PENDING".equals(r.status) && !"REJECTED".equals(r.status)) {
            throw ApiException.badRequest("Chỉ có thể sửa chỉ số đang chờ duyệt hoặc bị từ chối");
        }
        BillingPeriod period = periodRepository.findById(r.billingPeriodId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy kỳ thanh toán"));
        ensurePeriodOpen(period);
        if (req.startReading() != null) r.startReading = req.startReading();
        if (req.endReading() != null) r.endReading = req.endReading();
        if (r.endReading.compareTo(r.startReading) < 0) {
            throw ApiException.badRequest("Chỉ số cuối phải lớn hơn hoặc bằng chỉ số đầu");
        }
        r.consumption = r.endReading.subtract(r.startReading).setScale(2, RoundingMode.HALF_UP);
        if (req.readingDate() != null) r.readingDate = req.readingDate();
        if (req.note() != null) r.note = req.note();
        r.status = "PENDING";
        r.recordedBy = user.id();
        r.verifiedBy = null;
        r.verifiedAt = null;
        r.rejectionReason = null;
        r.updatedAt = LocalDateTime.now();
        readingRepository.save(r);
        auditService.log(user.id(), "Cập nhật chỉ số công tơ", "METER_READING", r.id, "Cập nhật chỉ số công tơ " + r.meterId);
        return viewService.meterReadingView(r);
    }

    @PatchMapping("/meter-readings/{id}/verify")
    public Map<String, Object> verifyReading(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        MeterReading r = readingRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy chỉ số"));
        if (!"PENDING".equals(r.status)) {
            throw ApiException.badRequest("Chỉ có thể duyệt chỉ số đang chờ");
        }
        BillingPeriod period = periodRepository.findById(r.billingPeriodId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy kỳ thanh toán"));
        ensurePeriodOpen(period);
        r.status = "VERIFIED";
        r.verifiedBy = user.id();
        r.verifiedAt = LocalDateTime.now();
        r.rejectionReason = null;
        r.updatedAt = LocalDateTime.now();
        readingRepository.save(r);
        auditService.log(user.id(), "Duyệt chỉ số công tơ", "METER_READING", r.id, "Đã duyệt chỉ số");
        return viewService.meterReadingView(r);
    }

    @PatchMapping("/meter-readings/{id}/reject")
    public Map<String, Object> rejectReading(@AuthenticationPrincipal AuthUser user,
                                             @PathVariable Long id, @RequestBody RejectRequest req) {
        MeterReading r = readingRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy chỉ số"));
        if (req.reason() == null || req.reason().isBlank()) {
            throw ApiException.badRequest("Vui lòng nhập lý do từ chối");
        }
        if (!"PENDING".equals(r.status)) {
            throw ApiException.badRequest("Chỉ có thể từ chối chỉ số đang chờ");
        }
        BillingPeriod period = periodRepository.findById(r.billingPeriodId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy kỳ thanh toán"));
        ensurePeriodOpen(period);
        r.status = "REJECTED";
        r.verifiedBy = user.id();
        r.verifiedAt = LocalDateTime.now();
        r.rejectionReason = req.reason();
        r.updatedAt = LocalDateTime.now();
        readingRepository.save(r);
        auditService.log(user.id(), "Từ chối chỉ số công tơ", "METER_READING", r.id, req.reason());
        return viewService.meterReadingView(r);
    }

    // ---------- Overview & debts ----------
    @GetMapping("/finance/overview")
    public Map<String, Object> overview(@RequestParam(required = false) Long billingPeriodId,
                                        @RequestParam(required = false) Long buildingId,
                                        @RequestParam(required = false) Long floorId,
                                        @RequestParam(required = false) Long apartmentId) {
        List<Invoice> invoices = billingPeriodId == null
                ? invoiceRepository.findAll()
                : invoiceRepository.findByBillingPeriodId(billingPeriodId);
        Set<Long> scope = scopeApartmentIds(buildingId, floorId, apartmentId);
        BigDecimal total = BigDecimal.ZERO;
        BigDecimal paid = BigDecimal.ZERO;
        long unpaid = 0;
        long overdue = 0;
        long effectiveCount = 0;
        for (Invoice i : invoices) {
            if ("CANCELLED".equals(i.status) || "DRAFT".equals(i.status)) continue;
            if (scope != null && !scope.contains(i.apartmentId)) continue;
            effectiveCount++;
            BigDecimal itemTotal = Common.nz(i.totalAmount);
            BigDecimal itemPaid = viewService.invoicePaid(i.id);
            total = total.add(itemTotal);
            paid = paid.add(itemPaid);
            if (itemTotal.subtract(itemPaid).signum() > 0) {
                unpaid++;
                if (i.dueDate != null && i.dueDate.isBefore(LocalDate.now())) overdue++;
            }
        }
        long apartments;
        long occupied;
        if (scope == null) {
            apartments = apartmentRepository.count();
            occupied = apartmentRepository.countByStatus("OCCUPIED");
        } else {
            List<Apartment> inScope = apartmentRepository.findAllById(scope);
            apartments = inScope.size();
            occupied = inScope.stream().filter(a -> "OCCUPIED".equals(a.status)).count();
        }
        long pendingPayments = paymentRepository.countByStatus("PENDING");
        long pendingReadings = billingPeriodId == null
                ? readingRepository.countByStatus("PENDING")
                : readingRepository.countByBillingPeriodIdAndStatus(billingPeriodId, "PENDING");
        return Common.map(
                "apartmentCount", apartments, "occupied", occupied, "vacant", apartments - occupied,
                "invoiceCount", effectiveCount, "totalAmount", total, "paidAmount", paid,
                "debt", total.subtract(paid).max(BigDecimal.ZERO), "unpaidInvoices", unpaid,
                "overdueInvoices", overdue, "pendingPayments", pendingPayments,
                "pendingReadings", pendingReadings);
    }

    @GetMapping("/finance/debts")
    public List<Map<String, Object>> debts(@RequestParam(required = false) Long buildingId,
                                           @RequestParam(required = false) Long floorId,
                                           @RequestParam(required = false) Long apartmentId) {
        List<Apartment> apartments = apartmentRepository.findAllByOrderByApartmentCodeAsc();
        Set<Long> scope = scopeApartmentIds(buildingId, floorId, apartmentId);
        if (scope != null) {
            apartments = apartments.stream().filter(a -> scope.contains(a.id)).toList();
        }
        List<Map<String, Object>> result = new ArrayList<>();
        for (Apartment a : apartments) {
            BigDecimal debt = viewService.apartmentDebt(a.id);
            if (debt.signum() > 0) {
                result.add(viewService.apartmentView(a));
            }
        }
        result.sort((x, y) -> ((BigDecimal) y.get("debt")).compareTo((BigDecimal) x.get("debt")));
        return result;
    }

}
