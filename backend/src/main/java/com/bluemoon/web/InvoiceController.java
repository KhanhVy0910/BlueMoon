package com.bluemoon.web;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import com.bluemoon.security.AuthUser;
import com.bluemoon.service.AuditService;
import com.bluemoon.service.InvoiceService;
import com.bluemoon.service.ViewService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
public class InvoiceController {
    private final InvoiceRepository invoiceRepository;
    private final InvoiceItemRepository invoiceItemRepository;
    private final PaymentRepository paymentRepository;
    private final ApartmentRepository apartmentRepository;
    private final BillingPeriodRepository periodRepository;
    private final FeeTypeRepository feeTypeRepository;
    private final AuditLogRepository auditLogRepository;
    private final ViewService viewService;
    private final InvoiceService invoiceService;
    private final AuditService auditService;

    public InvoiceController(InvoiceRepository invoiceRepository, InvoiceItemRepository invoiceItemRepository,
                             PaymentRepository paymentRepository, ApartmentRepository apartmentRepository,
                             BillingPeriodRepository periodRepository, FeeTypeRepository feeTypeRepository,
                             AuditLogRepository auditLogRepository, ViewService viewService,
                             InvoiceService invoiceService, AuditService auditService) {
        this.invoiceRepository = invoiceRepository;
        this.invoiceItemRepository = invoiceItemRepository;
        this.paymentRepository = paymentRepository;
        this.apartmentRepository = apartmentRepository;
        this.periodRepository = periodRepository;
        this.feeTypeRepository = feeTypeRepository;
        this.auditLogRepository = auditLogRepository;
        this.viewService = viewService;
        this.invoiceService = invoiceService;
        this.auditService = auditService;
    }

    public record GenerateRequest(Long periodId, Long buildingId) {
    }

    public record AdjustRequest(BigDecimal amount, String reason) {
    }

    public record PaymentRequest(Long invoiceId, BigDecimal amount, String method, String paidAt, String note) {
    }

    @GetMapping("/invoices")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT')")
    public List<Map<String, Object>> invoices(@RequestParam(required = false) Long periodId,
                                              @RequestParam(required = false) Long buildingId,
                                              @RequestParam(required = false) String status,
                                              @RequestParam(required = false) String search,
                                              @RequestParam(required = false) Long apartmentId) {
        Set<Long> apartmentIds = buildingId == null ? null : apartmentRepository.findByBuildingId(buildingId)
                .stream().map(a -> a.id).collect(Collectors.toSet());
        return invoiceRepository.findAll().stream()
                .filter(i -> periodId == null || periodId.equals(i.periodId))
                .filter(i -> apartmentId == null || apartmentId.equals(i.apartmentId))
                .filter(i -> apartmentIds == null || apartmentIds.contains(i.apartmentId))
                .filter(i -> status == null || status.isBlank() || status.equals(i.status))
                .filter(i -> {
                    if (search == null || search.isBlank()) return true;
                    String q = search.toLowerCase();
                    Apartment a = apartmentRepository.findById(i.apartmentId).orElse(null);
                    return i.code.toLowerCase().contains(q) || (a != null && a.code.toLowerCase().contains(q));
                })
                .sorted(Comparator.comparing((Invoice i) -> i.issuedAt).reversed())
                .map(viewService::invoiceView).toList();
    }

    @GetMapping("/invoices/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT')")
    public Map<String, Object> invoiceDetail(@PathVariable Long id) {
        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy hóa đơn"));
        Map<String, Object> result = viewService.invoiceView(invoice);
        List<InvoiceItem> items = invoiceItemRepository.findByInvoiceId(id);
        Map<Long, FeeType> fees = feeTypeRepository.findAll().stream()
                .collect(Collectors.toMap(f -> f.id, f -> f));
        result.put("items", items.stream().map(item -> {
            FeeType fee = item.feeTypeId == null ? null : fees.get(item.feeTypeId);
            return Common.map("id", item.id, "feeTypeId", item.feeTypeId,
                    "feeTypeCode", fee == null ? "" : fee.code,
                    "feeTypeName", fee == null ? "Điều chỉnh" : fee.name,
                    "description", item.description, "quantity", item.quantity,
                    "unitPrice", item.unitPrice, "amount", item.amount);
        }).toList());
        result.put("paymentList", paymentRepository.findByInvoiceIdOrderByPaidAtDesc(id).stream()
                .map(viewService::paymentView).toList());
        BillingPeriod period = periodRepository.findById(invoice.periodId).orElse(null);
        result.put("periodStart", period == null ? null : period.startDate);
        result.put("periodEnd", period == null ? null : period.endDate);
        result.put("history", auditLogRepository
                .findByEntityTypeAndEntityIdOrderByCreatedAtDesc("INVOICE", String.valueOf(id)));
        return result;
    }

    @PostMapping("/invoices/preview")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public Map<String, Object> preview(@RequestBody GenerateRequest request) {
        BillingPeriod period = findPeriod(request.periodId());
        invoiceService.validatePeriod(period);
        List<Map<String, Object>> drafts = invoiceService.preview(period,
                invoiceService.apartmentsFor(request.buildingId()));
        return Common.map("period", period, "apartments", drafts,
                "totalApartments", drafts.size(),
                "totalAmount", drafts.stream().map(d -> (BigDecimal) d.get("total"))
                        .reduce(BigDecimal.ZERO, BigDecimal::add));
    }

    @PostMapping("/invoices/generate")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public Map<String, Object> generate(@RequestBody GenerateRequest request,
                                        @AuthenticationPrincipal AuthUser user) {
        BillingPeriod period = findPeriod(request.periodId());
        invoiceService.validatePeriod(period);
        return invoiceService.generate(period, invoiceService.apartmentsFor(request.buildingId()), user.username());
    }

    @PatchMapping("/invoices/{id}/cancel")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public Map<String, Object> cancel(@PathVariable Long id, @RequestBody Map<String, String> body,
                                      @AuthenticationPrincipal AuthUser user) {
        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy hóa đơn"));
        if ("CANCELLED".equals(invoice.status)) {
            throw ApiException.badRequest("Hóa đơn đã được hủy trước đó");
        }
        if (Common.nz(invoice.paidAmount).signum() > 0) {
            throw ApiException.badRequest("Không thể hủy hóa đơn đã phát sinh thanh toán. Vui lòng tạo nghiệp vụ điều chỉnh/hoàn tiền.");
        }
        String reason = body.getOrDefault("reason", "").trim();
        if (reason.isBlank()) {
            throw ApiException.badRequest("Vui lòng nhập lý do hủy hóa đơn");
        }
        invoice.status = "CANCELLED";
        invoice.note = (invoice.note == null ? "" : invoice.note + " | ") + "Hủy: " + reason;
        invoiceRepository.save(invoice);
        auditService.log(user.username(), "Hủy hóa đơn", "INVOICE", invoice.id,
                "Lý do: " + reason + " | Mã: " + invoice.code);
        return viewService.invoiceView(invoice);
    }

    @PatchMapping("/invoices/{id}/adjust")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public Map<String, Object> adjust(@PathVariable Long id, @RequestBody AdjustRequest request,
                                      @AuthenticationPrincipal AuthUser user) {
        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy hóa đơn"));
        if ("CANCELLED".equals(invoice.status)) {
            throw ApiException.badRequest("Không thể điều chỉnh hóa đơn đã hủy");
        }
        if (request.amount() == null || request.amount().signum() == 0) {
            throw ApiException.badRequest("Số tiền điều chỉnh phải khác 0");
        }
        if (request.reason() == null || request.reason().isBlank()) {
            throw ApiException.badRequest("Vui lòng nhập lý do điều chỉnh");
        }
        BigDecimal newTotal = Common.nz(invoice.totalAmount).add(request.amount());
        if (newTotal.signum() < 0) {
            throw ApiException.badRequest("Tổng hóa đơn sau điều chỉnh không được âm");
        }
        if (newTotal.compareTo(Common.nz(invoice.paidAmount)) < 0) {
            throw ApiException.badRequest("Tổng hóa đơn không được nhỏ hơn số tiền đã thanh toán");
        }
        InvoiceItem item = new InvoiceItem();
        item.invoiceId = invoice.id;
        item.description = "Điều chỉnh hóa đơn: " + request.reason();
        item.quantity = BigDecimal.ONE;
        item.unitPrice = request.amount();
        item.amount = request.amount().setScale(0, RoundingMode.HALF_UP);
        invoiceItemRepository.save(item);
        invoice.totalAmount = newTotal;
        invoice.status = invoice.paidAmount.compareTo(newTotal) >= 0 ? "PAID"
                : invoice.paidAmount.signum() > 0 ? "PARTIALLY_PAID"
                : invoice.dueDate.isBefore(LocalDate.now()) ? "OVERDUE" : "ISSUED";
        invoiceRepository.save(invoice);
        auditService.log(user.username(), "Điều chỉnh hóa đơn", "INVOICE", invoice.id,
                "Số tiền: " + request.amount() + " | Lý do: " + request.reason());
        return viewService.invoiceView(invoice);
    }

    @GetMapping("/payments")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT')")
    public List<Map<String, Object>> payments(@RequestParam(required = false) Long buildingId,
                                              @RequestParam(required = false) String method,
                                              @RequestParam(required = false) String status,
                                              @RequestParam(required = false) String search,
                                              @RequestParam(required = false) String from,
                                              @RequestParam(required = false) String to) {
        Set<Long> apartmentIds = buildingId == null ? null : apartmentRepository.findByBuildingId(buildingId)
                .stream().map(a -> a.id).collect(Collectors.toSet());
        LocalDate fromDate = Common.date(from);
        LocalDate toDate = Common.date(to);
        return paymentRepository.findAll().stream()
                .filter(p -> apartmentIds == null || apartmentIds.contains(p.apartmentId))
                .filter(p -> method == null || method.isBlank() || method.equals(p.method))
                .filter(p -> status == null || status.isBlank() || status.equals(p.status))
                .filter(p -> fromDate == null || !p.paidAt.toLocalDate().isBefore(fromDate))
                .filter(p -> toDate == null || !p.paidAt.toLocalDate().isAfter(toDate))
                .filter(p -> {
                    if (search == null || search.isBlank()) return true;
                    String q = search.toLowerCase();
                    Invoice i = invoiceRepository.findById(p.invoiceId).orElse(null);
                    Apartment a = apartmentRepository.findById(p.apartmentId).orElse(null);
                    return p.code.toLowerCase().contains(q) || (i != null && i.code.toLowerCase().contains(q))
                            || (a != null && a.code.toLowerCase().contains(q));
                })
                .sorted(Comparator.comparing((Payment p) -> p.paidAt).reversed())
                .map(viewService::paymentView).toList();
    }

    @PostMapping("/payments")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    @Transactional
    public Map<String, Object> createPayment(@RequestBody PaymentRequest request,
                                             @AuthenticationPrincipal AuthUser user) {
        if (request.invoiceId() == null || request.amount() == null || request.amount().signum() <= 0) {
            throw ApiException.badRequest("Số tiền thanh toán phải lớn hơn 0");
        }
        Invoice invoice = invoiceRepository.findById(request.invoiceId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy hóa đơn"));
        if ("CANCELLED".equals(invoice.status)) {
            throw ApiException.badRequest("Hóa đơn đã hủy, không thể ghi nhận thanh toán");
        }
        BigDecimal debt = Common.nz(invoice.totalAmount).subtract(Common.nz(invoice.paidAmount));
        if (request.amount().compareTo(debt) > 0) {
            throw ApiException.badRequest("Số tiền thanh toán vượt quá công nợ hiện tại (" + debt + " đ)");
        }
        Payment payment = new Payment();
        payment.code = "PAY-" + LocalDateTime.now().format(java.time.format.DateTimeFormatter.ofPattern("yyyyMMddHHmmss"))
                + "-" + (100 + (int) (Math.random() * 900));
        payment.invoiceId = invoice.id;
        payment.apartmentId = invoice.apartmentId;
        payment.amount = request.amount();
        payment.method = request.method() == null ? "CASH" : request.method();
        payment.paidAt = request.paidAt() == null || request.paidAt().isBlank()
                ? LocalDateTime.now() : LocalDateTime.parse(request.paidAt());
        payment.recordedBy = user.fullName();
        payment.status = "CONFIRMED";
        payment.note = request.note();
        paymentRepository.save(payment);
        invoice.paidAmount = Common.nz(invoice.paidAmount).add(request.amount());
        invoice.status = invoice.paidAmount.compareTo(Common.nz(invoice.totalAmount)) >= 0 ? "PAID" : "PARTIALLY_PAID";
        invoiceRepository.save(invoice);
        auditService.log(user.username(), "Ghi nhận thanh toán", "PAYMENT", payment.id,
                "Hóa đơn " + invoice.code + " | Số tiền: " + payment.amount);
        return viewService.paymentView(payment);
    }

    private BillingPeriod findPeriod(Long periodId) {
        if (periodId == null) throw ApiException.badRequest("Vui lòng chọn kỳ thanh toán");
        return periodRepository.findById(periodId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy kỳ thanh toán"));
    }

}
