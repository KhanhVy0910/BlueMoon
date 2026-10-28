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
import java.time.LocalDateTime;
import java.util.*;

@Service
public class InvoiceService {
    private final ApartmentRepository apartmentRepository;
    private final FeeTypeRepository feeTypeRepository;
    private final MeterReadingRepository meterReadingRepository;
    private final VehicleRepository vehicleRepository;
    private final InvoiceRepository invoiceRepository;
    private final InvoiceItemRepository invoiceItemRepository;
    private final AuditService auditService;

    public InvoiceService(ApartmentRepository apartmentRepository, FeeTypeRepository feeTypeRepository,
                          MeterReadingRepository meterReadingRepository, VehicleRepository vehicleRepository,
                          InvoiceRepository invoiceRepository, InvoiceItemRepository invoiceItemRepository,
                          AuditService auditService) {
        this.apartmentRepository = apartmentRepository;
        this.feeTypeRepository = feeTypeRepository;
        this.meterReadingRepository = meterReadingRepository;
        this.vehicleRepository = vehicleRepository;
        this.invoiceRepository = invoiceRepository;
        this.invoiceItemRepository = invoiceItemRepository;
        this.auditService = auditService;
    }

    public List<Map<String, Object>> preview(BillingPeriod period, List<Apartment> apartments) {
        List<Map<String, Object>> result = new ArrayList<>();
        for (Apartment a : apartments) {
            List<InvoiceItem> items = buildItems(a, period);
            BigDecimal total = items.stream().map(i -> i.amount).reduce(BigDecimal.ZERO, BigDecimal::add);
            boolean exists = invoiceRepository.findByApartmentIdAndPeriodId(a.id, period.id).isPresent();
            result.add(Common.map(
                    "apartmentId", a.id, "apartmentCode", a.code, "area", a.area,
                    "items", items.stream().map(this::itemMap).toList(),
                    "total", total, "exists", exists));
        }
        return result;
    }

    private Map<String, Object> itemMap(InvoiceItem item) {
        return Common.map("feeTypeId", item.feeTypeId, "description", item.description,
                "quantity", item.quantity, "unitPrice", item.unitPrice, "amount", item.amount);
    }

    @Transactional
    public Map<String, Object> generate(BillingPeriod period, List<Apartment> apartments, String username) {
        int created = 0;
        int skipped = 0;
        BigDecimal total = BigDecimal.ZERO;
        for (Apartment a : apartments) {
            if (invoiceRepository.findByApartmentIdAndPeriodId(a.id, period.id).isPresent()) {
                skipped++;
                continue;
            }
            List<InvoiceItem> items = buildItems(a, period);
            if (items.isEmpty()) {
                skipped++;
                continue;
            }
            Invoice invoice = new Invoice();
            invoice.code = "INV-" + period.code + "-" + a.code;
            invoice.apartmentId = a.id;
            invoice.periodId = period.id;
            invoice.issuedAt = LocalDateTime.now();
            invoice.dueDate = period.endDate.plusDays(15);
            invoice.status = "ISSUED";
            invoice.totalAmount = items.stream().map(i -> i.amount).reduce(BigDecimal.ZERO, BigDecimal::add);
            invoice.paidAmount = BigDecimal.ZERO;
            invoiceRepository.save(invoice);
            for (InvoiceItem item : items) {
                item.invoiceId = invoice.id;
                invoiceItemRepository.save(item);
            }
            created++;
            total = total.add(invoice.totalAmount);
        }
        Map<String, Object> result = Common.map("created", created, "skipped", skipped, "total", total,
                "periodId", period.id, "periodName", period.name);
        auditService.log(username, "Phát hành hóa đơn", "INVOICE", period.id,
                "Phát hành " + created + " hóa đơn kỳ " + period.name + ", bỏ qua " + skipped);
        return result;
    }

    private List<InvoiceItem> buildItems(Apartment a, BillingPeriod period) {
        Map<String, FeeType> fees = new HashMap<>();
        feeTypeRepository.findByStatus("ACTIVE").forEach(f -> fees.put(f.code, f));
        List<InvoiceItem> items = new ArrayList<>();
        String suffix = period.name.toLowerCase();
        FeeType management = fees.get("FEE-MGMT");
        if (management != null) {
            items.add(item(management, "Phí quản lý " + suffix + " (" + a.area + " m²)", a.area, management.unitPrice));
        }
        FeeType electric = fees.get("FEE-ELECTRIC");
        MeterReading electricReading = meterReadingRepository
                .findByApartmentIdAndPeriodIdAndMeterType(a.id, period.id, "ELECTRIC").orElse(null);
        if (electric != null && electricReading != null) {
            BigDecimal usage = electricReading.currentValue.subtract(electricReading.previousValue).max(BigDecimal.ZERO);
            items.add(item(electric, "Tiền điện " + suffix + " (" + usage + " kWh)", usage, electric.unitPrice));
        }
        FeeType water = fees.get("FEE-WATER");
        MeterReading waterReading = meterReadingRepository
                .findByApartmentIdAndPeriodIdAndMeterType(a.id, period.id, "WATER").orElse(null);
        if (water != null && waterReading != null) {
            BigDecimal usage = waterReading.currentValue.subtract(waterReading.previousValue).max(BigDecimal.ZERO);
            items.add(item(water, "Tiền nước " + suffix + " (" + usage + " m³)", usage, water.unitPrice));
        }
        FeeType moto = fees.get("FEE-MOTO");
        long motoCount = vehicleRepository.countByApartmentIdAndVehicleTypeAndStatus(a.id, "MOTORBIKE", "ACTIVE");
        if (moto != null && motoCount > 0) {
            items.add(item(moto, "Phí gửi xe máy " + suffix + " (" + motoCount + " xe)",
                    BigDecimal.valueOf(motoCount), moto.unitPrice));
        }
        FeeType car = fees.get("FEE-CAR");
        long carCount = vehicleRepository.countByApartmentIdAndVehicleTypeAndStatus(a.id, "CAR", "ACTIVE");
        if (car != null && carCount > 0) {
            items.add(item(car, "Phí gửi ô tô " + suffix + " (" + carCount + " xe)",
                    BigDecimal.valueOf(carCount), car.unitPrice));
        }
        FeeType service = fees.get("FEE-SERVICE");
        if (service != null) {
            items.add(item(service, "Phí dịch vụ chung " + suffix, BigDecimal.ONE, service.unitPrice));
        }
        return items;
    }

    private InvoiceItem item(FeeType fee, String description, BigDecimal quantity, BigDecimal unitPrice) {
        InvoiceItem item = new InvoiceItem();
        item.feeTypeId = fee.id;
        item.description = description;
        item.quantity = quantity;
        item.unitPrice = unitPrice;
        item.amount = quantity.multiply(unitPrice).setScale(0, RoundingMode.HALF_UP);
        return item;
    }

    public List<Apartment> apartmentsFor(Long buildingId) {
        if (buildingId == null) {
            return apartmentRepository.findAll();
        }
        return apartmentRepository.findByBuildingId(buildingId);
    }

    public BigDecimal invoiceDebt(Invoice invoice) {
        return Common.nz(invoice.totalAmount).subtract(Common.nz(invoice.paidAmount)).max(BigDecimal.ZERO);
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
