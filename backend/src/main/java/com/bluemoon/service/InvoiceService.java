package com.bluemoon.service;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import com.bluemoon.web.ApiException;
import com.bluemoon.web.Common;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

@Service
public class InvoiceService {
    private final ApartmentRepository apartmentRepository;
    private final FeeTypeRepository feeTypeRepository;
    private final MeterRepository meterRepository;
    private final MeterReadingRepository meterReadingRepository;
    private final VehicleRepository vehicleRepository;
    private final VehicleRegistrationRepository vehicleRegistrationRepository;
    private final InvoiceRepository invoiceRepository;
    private final InvoiceItemRepository invoiceItemRepository;
    private final PaymentAllocationRepository allocationRepository;
    private final PaymentRepository paymentRepository;
    private final AuditService auditService;

    public InvoiceService(ApartmentRepository apartmentRepository, FeeTypeRepository feeTypeRepository,
                          MeterRepository meterRepository, MeterReadingRepository meterReadingRepository,
                          VehicleRepository vehicleRepository,
                          VehicleRegistrationRepository vehicleRegistrationRepository,
                          InvoiceRepository invoiceRepository, InvoiceItemRepository invoiceItemRepository,
                          PaymentAllocationRepository allocationRepository, PaymentRepository paymentRepository,
                          AuditService auditService) {
        this.apartmentRepository = apartmentRepository;
        this.feeTypeRepository = feeTypeRepository;
        this.meterRepository = meterRepository;
        this.meterReadingRepository = meterReadingRepository;
        this.vehicleRepository = vehicleRepository;
        this.vehicleRegistrationRepository = vehicleRegistrationRepository;
        this.invoiceRepository = invoiceRepository;
        this.invoiceItemRepository = invoiceItemRepository;
        this.allocationRepository = allocationRepository;
        this.paymentRepository = paymentRepository;
        this.auditService = auditService;
    }

    public List<Map<String, Object>> preview(BillingPeriod period, List<Apartment> apartments) {
        List<Map<String, Object>> result = new ArrayList<>();
        for (Apartment a : apartments) {
            List<InvoiceItem> items = buildItems(a, period);
            BigDecimal total = items.stream().map(i -> i.amount).reduce(BigDecimal.ZERO, BigDecimal::add);
            boolean exists = invoiceRepository.existsByApartmentIdAndBillingPeriodId(a.id, period.id);
            result.add(Common.map(
                    "apartmentId", a.id, "apartmentCode", a.apartmentCode, "area", a.area,
                    "items", items.stream().map(this::itemMap).toList(),
                    "total", total, "exists", exists));
        }
        return result;
    }

    private Map<String, Object> itemMap(InvoiceItem item) {
        return Common.map("feeTypeId", item.feeTypeId, "description", item.description,
                "quantity", item.quantity, "unit", item.unit,
                "unitPrice", item.unitPrice, "amount", item.amount);
    }

    @Transactional
    public Map<String, Object> generate(BillingPeriod period, List<Apartment> apartments, Long actorId) {
        int created = 0;
        int recreated = 0;
        int skipped = 0;
        BigDecimal total = BigDecimal.ZERO;
        for (Apartment a : apartments) {
            Invoice invoice = invoiceRepository.findByApartmentIdAndBillingPeriodId(a.id, period.id).orElse(null);
            if (invoice != null && !"CANCELLED".equals(invoice.status)) {
                skipped++;
                continue;
            }
            List<InvoiceItem> items = buildItems(a, period);
            if (items.isEmpty()) {
                skipped++;
                continue;
            }
            if (invoice == null) {
                invoice = new Invoice();
                invoice.invoiceNumber = "INV-" + period.code + "-" + a.apartmentCode;
                invoice.apartmentId = a.id;
                invoice.billingPeriodId = period.id;
                invoice.createdBy = actorId;
                created++;
            } else {
                invoiceItemRepository.deleteAll(invoiceItemRepository.findByInvoiceId(invoice.id));
                invoiceItemRepository.flush();
                recreated++;
            }
            invoice.dueDate = period.dueDate;
            invoice.status = "DRAFT";
            invoice.totalAmount = items.stream().map(i -> i.amount).reduce(BigDecimal.ZERO, BigDecimal::add);
            invoice.issuedBy = null;
            invoice.issuedAt = null;
            invoice.cancelledBy = null;
            invoice.cancelledAt = null;
            invoice.cancelReason = null;
            invoice.updatedAt = java.time.LocalDateTime.now();
            invoiceRepository.save(invoice);
            for (InvoiceItem item : items) {
                item.invoiceId = invoice.id;
                invoiceItemRepository.save(item);
            }
            total = total.add(invoice.totalAmount);
        }
        Map<String, Object> result = Common.map("created", created, "recreated", recreated,
                "skipped", skipped, "total", total,
                "periodId", period.id, "periodName", period.name);
        auditService.log(actorId, "Phát hành hóa đơn", "INVOICE", period.id,
                "Phát hành " + created + " hóa đơn, tạo lại " + recreated
                        + " hóa đơn đã hủy kỳ " + period.name + ", bỏ qua " + skipped);
        return result;
    }

    private List<InvoiceItem> buildItems(Apartment a, BillingPeriod period) {
        List<InvoiceItem> items = new ArrayList<>();
        String suffix = period.name.toLowerCase();
        for (FeeType fee : feeTypeRepository.findByIsActiveTrue()) {
            BigDecimal quantity;
            String description;
            Long meterReadingId = null;
            switch (fee.dataSource) {
                case "APARTMENT" -> {
                    if ("PER_AREA".equals(fee.calculationMethod)) {
                        quantity = a.area;
                        description = fee.name + " " + suffix + " (" + a.area + " m²)";
                    } else {
                        quantity = BigDecimal.ONE;
                        description = fee.name + " " + suffix;
                    }
                }
                case "METER" -> {
                    Meter meter = meterRepository
                            .findFirstByApartmentIdAndMeterTypeAndStatus(a.id, fee.meterType, "ACTIVE").orElse(null);
                    if (meter == null) {
                        continue;
                    }
                    MeterReading reading = meterReadingRepository
                            .findByMeterIdAndBillingPeriodId(meter.id, period.id).orElse(null);
                    if (reading == null || !"VERIFIED".equals(reading.status)) {
                        continue;
                    }
                    BigDecimal consumption = reading.consumption != null ? reading.consumption
                            : Common.nz(reading.endReading).subtract(Common.nz(reading.startReading));
                    if (consumption.signum() <= 0) {
                        continue;
                    }
                    quantity = consumption;
                    meterReadingId = reading.id;
                    description = fee.name + " " + suffix + " (" + consumption + " " + safeUnit(fee) + ")";
                }
                case "VEHICLE" -> {
                    long count = activeVehicleCount(a.id, fee.vehicleType);
                    if (count <= 0) {
                        continue;
                    }
                    quantity = BigDecimal.valueOf(count);
                    description = fee.name + " " + suffix + " (" + count + " xe)";
                }
                default -> {
                    if ("FREE_AMOUNT".equals(fee.calculationMethod)) {
                        continue;
                    }
                    quantity = BigDecimal.ONE;
                    description = fee.name + " " + suffix;
                }
            }
            BigDecimal unitPrice = Common.nz(fee.defaultUnitPrice);
            InvoiceItem item = new InvoiceItem();
            item.feeTypeId = fee.id;
            item.description = description;
            item.quantity = quantity;
            item.unit = safeUnit(fee);
            item.unitPrice = unitPrice;
            item.amount = quantity.multiply(unitPrice).setScale(2, RoundingMode.HALF_UP);
            item.meterReadingId = meterReadingId;
            items.add(item);
        }
        return items;
    }

    private long activeVehicleCount(Long apartmentId, String vehicleType) {
        long count = 0;
        for (VehicleRegistration reg : vehicleRegistrationRepository.findByApartmentIdAndStatus(apartmentId, "ACTIVE")) {
            Vehicle v = vehicleRepository.findById(reg.vehicleId).orElse(null);
            if (v != null && Objects.equals(v.vehicleType, vehicleType)) {
                count++;
            }
        }
        return count;
    }

    private String safeUnit(FeeType fee) {
        if (fee.unit != null && !fee.unit.isBlank()) {
            return fee.unit;
        }
        return switch (left(fee.dataSource)) {
            case "METER" -> "ELECTRICITY".equals(fee.meterType) ? "kWh" : "m³";
            case "VEHICLE" -> "xe";
            case "APARTMENT" -> "tháng";
            default -> "lượt";
        };
    }

    private String left(String value) {
        return value == null ? "" : value;
    }

    public BigDecimal invoiceDebt(Invoice invoice) {
        BigDecimal paid = allocationRepository.findByIdInvoiceId(invoice.id).stream()
                .filter(al -> paymentRepository.findById(al.id.paymentId)
                        .map(p -> "CONFIRMED".equals(p.status)).orElse(false))
                .map(al -> Common.nz(al.amount)).reduce(BigDecimal.ZERO, BigDecimal::add);
        return Common.nz(invoice.totalAmount).subtract(paid).max(BigDecimal.ZERO);
    }

    public void validatePeriod(BillingPeriod period) {
        if (period == null) throw ApiException.badRequest("Kỳ thanh toán không hợp lệ");
        if (period.startDate == null || period.endDate == null || period.startDate.isAfter(period.endDate)) {
            throw ApiException.badRequest("Khoảng thời gian của kỳ thanh toán không hợp lệ");
        }
        if (period.endDate.isAfter(LocalDate.now().plusMonths(2))) {
            throw ApiException.badRequest("Không thể lập hóa đơn cho kỳ quá xa trong tương lai");
        }
    }

}
