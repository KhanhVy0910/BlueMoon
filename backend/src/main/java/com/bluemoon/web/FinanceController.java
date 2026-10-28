package com.bluemoon.web;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import com.bluemoon.security.AuthUser;
import com.bluemoon.service.AuditService;
import com.bluemoon.service.InvoiceService;
import com.bluemoon.service.ViewService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
public class FinanceController {
    private final FeeTypeRepository feeTypeRepository;
    private final BillingPeriodRepository periodRepository;
    private final MeterReadingRepository meterReadingRepository;
    private final ApartmentRepository apartmentRepository;
    private final BuildingRepository buildingRepository;
    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final SettingRepository settingRepository;
    private final ViewService viewService;
    private final InvoiceService invoiceService;
    private final AuditService auditService;

    public FinanceController(FeeTypeRepository feeTypeRepository, BillingPeriodRepository periodRepository,
                             MeterReadingRepository meterReadingRepository, ApartmentRepository apartmentRepository,
                             BuildingRepository buildingRepository, InvoiceRepository invoiceRepository,
                             PaymentRepository paymentRepository, SettingRepository settingRepository,
                             ViewService viewService, InvoiceService invoiceService, AuditService auditService) {
        this.feeTypeRepository = feeTypeRepository;
        this.periodRepository = periodRepository;
        this.meterReadingRepository = meterReadingRepository;
        this.apartmentRepository = apartmentRepository;
        this.buildingRepository = buildingRepository;
        this.invoiceRepository = invoiceRepository;
        this.paymentRepository = paymentRepository;
        this.settingRepository = settingRepository;
        this.viewService = viewService;
        this.invoiceService = invoiceService;
        this.auditService = auditService;
    }

    public record FeeTypeRequest(String code, String name, String category, String unit, String formula,
                                 BigDecimal unitPrice, String startDate, String endDate, String status) {
    }

    public record PeriodRequest(String code, String name, String startDate, String endDate, String status) {
    }

    public record MeterRequest(Long apartmentId, Long periodId, String meterType, BigDecimal previousValue,
                               BigDecimal currentValue, String recordedBy, String recordedAt, String adjustmentReason) {
    }

    @GetMapping("/fee-types")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT')")
    public List<FeeType> feeTypes(@RequestParam(required = false) String status) {
        return feeTypeRepository.findAll().stream()
                .filter(f -> status == null || status.isBlank() || status.equals(f.status))
                .sorted(Comparator.comparing(f -> f.code)).toList();
    }

    @PostMapping("/fee-types")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public FeeType createFee(@RequestBody FeeTypeRequest request, @AuthenticationPrincipal AuthUser user) {
        validateFee(request, null);
        FeeType f = new FeeType();
        applyFee(f, request);
        feeTypeRepository.save(f);
        auditService.log(user.username(), "Tạo danh mục phí", "FEE_TYPE", f.id, "Tạo phí " + f.name);
        return f;
    }

    @PutMapping("/fee-types/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public FeeType updateFee(@PathVariable Long id, @RequestBody FeeTypeRequest request,
                             @AuthenticationPrincipal AuthUser user) {
        FeeType f = feeTypeRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy danh mục phí"));
        validateFee(request, id);
        applyFee(f, request);
        feeTypeRepository.save(f);
        auditService.log(user.username(), "Cập nhật danh mục phí", "FEE_TYPE", f.id, "Cập nhật phí " + f.name);
        return f;
    }

    @PatchMapping("/fee-types/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public FeeType feeStatus(@PathVariable Long id, @RequestBody Map<String, String> body,
                             @AuthenticationPrincipal AuthUser user) {
        FeeType f = feeTypeRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy danh mục phí"));
        f.status = body.getOrDefault("status", "ACTIVE");
        feeTypeRepository.save(f);
        auditService.log(user.username(), "Đổi trạng thái phí", "FEE_TYPE", f.id, "Trạng thái: " + f.status);
        return f;
    }

    private void validateFee(FeeTypeRequest r, Long excludeId) {
        if (r.code() == null || r.code().isBlank() || r.name() == null || r.name().isBlank()) {
            throw ApiException.badRequest("Mã và tên phí không được để trống");
        }
        if (r.unitPrice() == null || r.unitPrice().signum() < 0) {
            throw ApiException.badRequest("Đơn giá phải lớn hơn hoặc bằng 0");
        }
        feeTypeRepository.findAll().stream()
                .filter(f -> !f.id.equals(excludeId))
                .filter(f -> f.code.equalsIgnoreCase(r.code().trim()))
                .findFirst().ifPresent(f -> {
                    throw ApiException.conflict("Mã phí đã tồn tại");
                });
    }

    private void applyFee(FeeType f, FeeTypeRequest r) {
        f.code = r.code().trim().toUpperCase();
        f.name = r.name().trim();
        f.category = r.category() == null ? "SERVICE" : r.category();
        f.unit = r.unit() == null ? "tháng" : r.unit();
        f.formula = r.formula() == null ? "FIXED" : r.formula();
        f.unitPrice = r.unitPrice();
        f.startDate = Common.date(r.startDate());
        f.endDate = Common.date(r.endDate());
        f.status = r.status() == null ? "ACTIVE" : r.status();
    }

    @GetMapping("/billing-periods")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT')")
    public List<BillingPeriod> periods() {
        return periodRepository.findAll().stream()
                .sorted(Comparator.comparing((BillingPeriod p) -> p.startDate).reversed()).toList();
    }

    @PostMapping("/billing-periods")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public BillingPeriod createPeriod(@RequestBody PeriodRequest request, @AuthenticationPrincipal AuthUser user) {
        validatePeriod(request, null);
        BillingPeriod p = new BillingPeriod();
        applyPeriod(p, request);
        periodRepository.save(p);
        auditService.log(user.username(), "Tạo kỳ hóa đơn", "BILLING_PERIOD", p.id, "Tạo kỳ " + p.name);
        return p;
    }

    @PutMapping("/billing-periods/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public BillingPeriod updatePeriod(@PathVariable Long id, @RequestBody PeriodRequest request,
                                      @AuthenticationPrincipal AuthUser user) {
        BillingPeriod p = periodRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy kỳ hóa đơn"));
        validatePeriod(request, id);
        applyPeriod(p, request);
        periodRepository.save(p);
        auditService.log(user.username(), "Cập nhật kỳ hóa đơn", "BILLING_PERIOD", p.id, "Cập nhật kỳ " + p.name);
        return p;
    }

    private void validatePeriod(PeriodRequest r, Long excludeId) {
        if (r.code() == null || r.code().isBlank() || r.name() == null || r.name().isBlank()
                || r.startDate() == null || r.endDate() == null) {
            throw ApiException.badRequest("Vui lòng nhập đầy đủ mã, tên và khoảng thời gian kỳ hóa đơn");
        }
        if (LocalDate.parse(r.startDate()).isAfter(LocalDate.parse(r.endDate()))) {
            throw ApiException.badRequest("Ngày bắt đầu phải trước ngày kết thúc");
        }
        periodRepository.findAll().stream()
                .filter(p -> !p.id.equals(excludeId))
                .filter(p -> p.code.equalsIgnoreCase(r.code().trim()))
                .findFirst().ifPresent(p -> {
                    throw ApiException.conflict("Mã kỳ hóa đơn đã tồn tại");
                });
    }

    private void applyPeriod(BillingPeriod p, PeriodRequest r) {
        p.code = r.code().trim();
        p.name = r.name().trim();
        p.startDate = LocalDate.parse(r.startDate());
        p.endDate = LocalDate.parse(r.endDate());
        p.status = r.status() == null ? "OPEN" : r.status();
    }

    @GetMapping("/meter-readings")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT')")
    public List<Map<String, Object>> meters(@RequestParam(required = false) Long periodId,
                                            @RequestParam(required = false) Long buildingId,
                                            @RequestParam(required = false) String meterType,
                                            @RequestParam(required = false) String status,
                                            @RequestParam(required = false) String search) {
        return meterReadingRepository.findAll().stream()
                .filter(m -> periodId == null || periodId.equals(m.periodId))
                .filter(m -> meterType == null || meterType.isBlank() || meterType.equals(m.meterType))
                .filter(m -> status == null || status.isBlank() || status.equals(m.status))
                .filter(m -> buildingId == null || apartmentRepository.findById(m.apartmentId)
                        .map(a -> buildingId.equals(a.buildingId)).orElse(false))
                .filter(m -> search == null || search.isBlank() || apartmentRepository.findById(m.apartmentId)
                        .map(a -> a.code.toLowerCase().contains(search.toLowerCase())).orElse(false))
                .sorted(Comparator.comparing((MeterReading m) -> m.recordedAt == null
                        ? LocalDateTime.MIN : m.recordedAt).reversed())
                .map(this::meterView).toList();
    }

    private Map<String, Object> meterView(MeterReading m) {
        Apartment a = apartmentRepository.findById(m.apartmentId).orElse(null);
        Building b = a == null ? null : buildingRepository.findById(a.buildingId).orElse(null);
        BillingPeriod p = periodRepository.findById(m.periodId).orElse(null);
        return Common.map(
                "id", m.id, "apartmentId", m.apartmentId, "apartmentCode", a == null ? "" : a.code,
                "buildingId", a == null ? null : a.buildingId, "buildingCode", b == null ? "" : b.code,
                "periodId", m.periodId, "periodName", p == null ? "" : p.name,
                "meterType", m.meterType, "previousValue", m.previousValue, "currentValue", m.currentValue,
                "consumption", m.currentValue.subtract(m.previousValue),
                "recordedBy", m.recordedBy, "recordedAt", m.recordedAt, "status", m.status);
    }

    @GetMapping("/meter-readings/previous")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT')")
    public Map<String, Object> previousMeter(@RequestParam Long apartmentId,
                                             @RequestParam String meterType) {
        List<MeterReading> readings = meterReadingRepository.findAll().stream()
                .filter(m -> apartmentId.equals(m.apartmentId) && meterType.equals(m.meterType))
                .sorted(Comparator.comparing((MeterReading m) -> m.recordedAt == null
                        ? LocalDateTime.MIN : m.recordedAt).reversed())
                .toList();
        if (readings.isEmpty()) {
            return Common.map("apartmentId", apartmentId, "meterType", meterType,
                    "currentValue", 0, "previousValue", 0, "readAt", null);
        }
        MeterReading latest = readings.get(0);
        return Common.map("apartmentId", apartmentId, "meterType", meterType,
                "currentValue", latest.currentValue, "previousValue", latest.previousValue,
                "readAt", latest.recordedAt, "periodId", latest.periodId);
    }

    @PostMapping("/meter-readings")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT','TECHNICIAN')")
    public Map<String, Object> createMeter(@RequestBody MeterRequest request,
                                           @AuthenticationPrincipal AuthUser user) {
        MeterReading m = new MeterReading();
        applyMeter(m, request);
        meterReadingRepository.save(m);
        auditService.log(user.username(), "Ghi chỉ số " + m.meterType, "METER", m.id,
                "Ghi chỉ số cho căn hộ " + m.apartmentId);
        return meterView(m);
    }

    @PutMapping("/meter-readings/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT','TECHNICIAN')")
    public Map<String, Object> updateMeter(@PathVariable Long id, @RequestBody MeterRequest request,
                                           @AuthenticationPrincipal AuthUser user) {
        MeterReading m = meterReadingRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy chỉ số"));
        applyMeter(m, request);
        meterReadingRepository.save(m);
        auditService.log(user.username(), "Cập nhật chỉ số", "METER", m.id,
                "Điều chỉnh chỉ số: " + request.adjustmentReason());
        return meterView(m);
    }

    @PostMapping("/meter-readings/bulk")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public Map<String, Object> bulkMeters(@RequestBody List<MeterRequest> requests,
                                          @AuthenticationPrincipal AuthUser user) {
        int success = 0;
        int failed = 0;
        for (MeterRequest request : requests) {
            try {
                MeterReading m = new MeterReading();
                applyMeter(m, request);
                meterReadingRepository.save(m);
                success++;
            } catch (Exception e) {
                failed++;
            }
        }
        auditService.log(user.username(), "Nhập chỉ số hàng loạt", "METER", null,
                "Nhập " + success + " chỉ số, " + failed + " lỗi");
        return Common.map("success", success, "failed", failed);
    }

    @PatchMapping("/meter-readings/{id}/verify")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public Map<String, Object> verifyMeter(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        MeterReading m = meterReadingRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy chỉ số"));
        m.status = "VERIFIED";
        meterReadingRepository.save(m);
        auditService.log(user.username(), "Xác minh chỉ số", "METER", m.id, "Xác minh chỉ số thành công");
        return meterView(m);
    }

    private void applyMeter(MeterReading m, MeterRequest request) {
        if (request.apartmentId() == null || request.periodId() == null
                || request.meterType() == null || request.previousValue() == null || request.currentValue() == null) {
            throw ApiException.badRequest("Vui lòng nhập đầy đủ thông tin chỉ số");
        }
        Apartment apartment = apartmentRepository.findById(request.apartmentId())
                .orElseThrow(() -> ApiException.badRequest("Căn hộ không tồn tại"));
        periodRepository.findById(request.periodId())
                .orElseThrow(() -> ApiException.badRequest("Kỳ ghi nhận không tồn tại"));
        if (request.previousValue().signum() < 0 || request.currentValue().signum() < 0) {
            throw ApiException.badRequest("Chỉ số không được âm");
        }
        boolean decreased = request.currentValue().compareTo(request.previousValue()) < 0;
        if (decreased && (request.adjustmentReason() == null || request.adjustmentReason().isBlank())) {
            throw ApiException.badRequest("Chỉ số cuối kỳ nhỏ hơn đầu kỳ. Vui lòng nhập lý do điều chỉnh.");
        }
        boolean duplicate = meterReadingRepository
                .findByApartmentIdAndPeriodIdAndMeterType(request.apartmentId(), request.periodId(), request.meterType())
                .map(existing -> !existing.id.equals(m.id)).orElse(false);
        if (duplicate) {
            throw ApiException.conflict("Chỉ số của căn hộ trong kỳ này đã tồn tại");
        }
        BigDecimal consumption = request.currentValue().subtract(request.previousValue());
        int threshold = settingRepository.findBySettingKey("finance.meter_warning_percent")
                .map(s -> Integer.parseInt(s.settingValue)).orElse(30);
        boolean high = request.previousValue().signum() > 0
                && consumption.multiply(BigDecimal.valueOf(100))
                .compareTo(request.previousValue().multiply(BigDecimal.valueOf(threshold))) > 0;
        m.apartmentId = apartment.id;
        m.periodId = request.periodId();
        m.meterType = request.meterType();
        m.previousValue = request.previousValue();
        m.currentValue = request.currentValue();
        m.recordedBy = request.recordedBy() == null ? "Ban quản lý" : request.recordedBy();
        m.recordedAt = request.recordedAt() == null || request.recordedAt().isBlank()
                ? LocalDateTime.now() : LocalDateTime.parse(request.recordedAt());
        m.status = decreased || high ? "WARNING" : "VERIFIED";
    }

    @GetMapping("/finance/overview")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT')")
    public Map<String, Object> overview(@RequestParam(required = false) Long periodId,
                                        @RequestParam(required = false) Long buildingId) {
        Set<Long> apartmentIds = apartmentIds(buildingId);
        List<Invoice> allInvoices = invoiceRepository.findAll().stream()
                .filter(i -> apartmentIds.contains(i.apartmentId))
                .toList();
        List<Invoice> invoices = allInvoices.stream()
                .filter(i -> periodId == null || periodId.equals(i.periodId))
                .filter(i -> !"CANCELLED".equals(i.status))
                .toList();
        BigDecimal totalInvoiced = invoices.stream().map(i -> Common.nz(i.totalAmount)).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalPaid = invoices.stream().map(i -> Common.nz(i.paidAmount)).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalDebt = totalInvoiced.subtract(totalPaid).max(BigDecimal.ZERO);
        long overdueCount = invoices.stream().filter(i -> i.dueDate.isBefore(LocalDate.now())
                && Common.nz(i.totalAmount).compareTo(Common.nz(i.paidAmount)) > 0
                && !"CANCELLED".equals(i.status)).count();

        List<BillingPeriod> periods = periodRepository.findAll().stream()
                .sorted(Comparator.comparing((BillingPeriod p) -> p.startDate)).toList();
        List<Payment> payments = paymentRepository.findAll().stream()
                .filter(p -> apartmentIds.contains(p.apartmentId)).toList();
        List<Map<String, Object>> monthly = new ArrayList<>();
        for (BillingPeriod p : periods) {
            YearMonth ym = YearMonth.from(p.startDate);
            BigDecimal required = allInvoices.stream().filter(i -> i.periodId.equals(p.id))
                    .filter(i -> !"CANCELLED".equals(i.status))
                    .map(i -> Common.nz(i.totalAmount)).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal collected = payments.stream()
                    .filter(pay -> YearMonth.from(pay.paidAt).equals(ym))
                    .map(pay -> Common.nz(pay.amount)).reduce(BigDecimal.ZERO, BigDecimal::add);
            monthly.add(Common.map("periodId", p.id, "label", "T" + String.format("%02d", p.startDate.getMonthValue()),
                    "required", required, "collected", collected));
        }

        Map<String, Map<String, Object>> byStatus = new LinkedHashMap<>();
        for (Invoice i : invoices) {
            Map<String, Object> entry = byStatus.computeIfAbsent(i.status, k -> Common.map(
                    "status", k, "count", 0L, "amount", BigDecimal.ZERO));
            entry.put("count", ((Number) entry.get("count")).longValue() + 1);
            entry.put("amount", ((BigDecimal) entry.get("amount")).add(Common.nz(i.totalAmount)));
        }

        List<Map<String, Object>> upcoming = invoices.stream()
                .filter(i -> Common.nz(i.totalAmount).compareTo(Common.nz(i.paidAmount)) > 0)
                .sorted(Comparator.comparing(i -> i.dueDate))
                .limit(10).map(viewService::invoiceView).toList();

        return Common.map(
                "totalInvoiced", totalInvoiced, "totalPaid", totalPaid, "totalDebt", totalDebt,
                "overdueCount", overdueCount, "invoiceCount", invoices.size(),
                "monthly", monthly, "statusBreakdown", new ArrayList<>(byStatus.values()),
                "upcoming", upcoming);
    }

    @GetMapping("/finance/debts")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT')")
    public Map<String, Object> debts(@RequestParam(required = false) Long buildingId,
                                     @RequestParam(required = false) Long periodId) {
        Set<Long> apartmentIds = apartmentIds(buildingId);
        List<Invoice> invoices = invoiceRepository.findAll().stream()
                .filter(i -> apartmentIds.contains(i.apartmentId))
                .filter(i -> periodId == null || periodId.equals(i.periodId))
                .filter(i -> !"CANCELLED".equals(i.status))
                .toList();
        Map<Long, List<Invoice>> byApartment = invoices.stream().collect(Collectors.groupingBy(i -> i.apartmentId));
        List<Map<String, Object>> rows = new ArrayList<>();
        BigDecimal totalDebt = BigDecimal.ZERO;
        BigDecimal overdueDebt = BigDecimal.ZERO;
        long overdue30 = 0;
        for (Map.Entry<Long, List<Invoice>> entry : byApartment.entrySet()) {
            BigDecimal total = entry.getValue().stream().map(i -> Common.nz(i.totalAmount)).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal paid = entry.getValue().stream().map(i -> Common.nz(i.paidAmount)).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal debt = total.subtract(paid).max(BigDecimal.ZERO);
            if (debt.signum() <= 0) continue;
            Apartment a = apartmentRepository.findById(entry.getKey()).orElse(null);
            if (a == null) continue;
            Building b = buildingRepository.findById(a.buildingId).orElse(null);
            Invoice oldest = entry.getValue().stream()
                    .filter(i -> Common.nz(i.totalAmount).compareTo(Common.nz(i.paidAmount)) > 0)
                    .min(Comparator.comparing(i -> i.dueDate)).orElse(null);
            long overdueDays = oldest == null ? 0 : Common.overdueDays(oldest.dueDate);
            BigDecimal overdueAmount = entry.getValue().stream()
                    .filter(i -> i.dueDate.isBefore(LocalDate.now())
                            && Common.nz(i.totalAmount).compareTo(Common.nz(i.paidAmount)) > 0)
                    .map(i -> Common.nz(i.totalAmount).subtract(Common.nz(i.paidAmount)))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            totalDebt = totalDebt.add(debt);
            overdueDebt = overdueDebt.add(overdueAmount);
            if (overdueDays > 30) overdue30++;
            rows.add(Common.map(
                    "apartmentId", a.id, "apartmentCode", a.code,
                    "buildingCode", b == null ? "" : b.code, "buildingName", b == null ? "" : b.name,
                    "total", total, "paid", paid, "debt", debt,
                    "overdueDays", overdueDays, "overdueDebt", overdueAmount,
                    "oldestInvoice", oldest == null ? "" : oldest.code,
                    "invoiceCount", entry.getValue().size()));
        }
        rows.sort(Comparator.comparing((Map<String, Object> m) -> (BigDecimal) m.get("debt")).reversed());
        return Common.map(
                "totalDebt", totalDebt, "apartmentCount", rows.size(),
                "overdueDebt", overdueDebt, "overdue30Count", overdue30,
                "rows", rows);
    }

    private Set<Long> apartmentIds(Long buildingId) {
        if (buildingId == null) {
            return apartmentRepository.findAll().stream().map(a -> a.id).collect(Collectors.toSet());
        }
        return apartmentRepository.findByBuildingId(buildingId).stream().map(a -> a.id).collect(Collectors.toSet());
    }
}
