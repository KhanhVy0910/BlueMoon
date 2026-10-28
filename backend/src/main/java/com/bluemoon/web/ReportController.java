package com.bluemoon.web;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import com.bluemoon.service.ViewService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/reports")
public class ReportController {
    private final ApartmentRepository apartmentRepository;
    private final BuildingRepository buildingRepository;
    private final ResidentRepository residentRepository;
    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final MaintenanceRequestRepository requestRepository;
    private final MaintenanceScheduleRepository scheduleRepository;
    private final FacilityRepository facilityRepository;
    private final VehicleRepository vehicleRepository;
    private final BillingPeriodRepository periodRepository;
    private final ViewService viewService;

    public ReportController(ApartmentRepository apartmentRepository, BuildingRepository buildingRepository,
                            ResidentRepository residentRepository, InvoiceRepository invoiceRepository,
                            PaymentRepository paymentRepository, MaintenanceRequestRepository requestRepository,
                            MaintenanceScheduleRepository scheduleRepository, FacilityRepository facilityRepository,
                            VehicleRepository vehicleRepository, BillingPeriodRepository periodRepository,
                            ViewService viewService) {
        this.apartmentRepository = apartmentRepository;
        this.buildingRepository = buildingRepository;
        this.residentRepository = residentRepository;
        this.invoiceRepository = invoiceRepository;
        this.paymentRepository = paymentRepository;
        this.requestRepository = requestRepository;
        this.scheduleRepository = scheduleRepository;
        this.facilityRepository = facilityRepository;
        this.vehicleRepository = vehicleRepository;
        this.periodRepository = periodRepository;
        this.viewService = viewService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT','TECHNICIAN')")
    public Map<String, Object> report(@RequestParam(defaultValue = "revenue") String type,
                                      @RequestParam(required = false) Long buildingId,
                                      @RequestParam(required = false) Long periodId) {
        Set<Long> apartmentIds = buildingId == null
                ? apartmentRepository.findAll().stream().map(a -> a.id).collect(Collectors.toSet())
                : apartmentRepository.findByBuildingId(buildingId).stream().map(a -> a.id).collect(Collectors.toSet());
        return switch (type) {
            case "debt" -> debt(apartmentIds);
            case "occupancy" -> occupancy();
            case "residents" -> residents();
            case "requests" -> requests(apartmentIds);
            case "maintenance", "maintenance-cost" -> maintenance(buildingId);
            case "payments" -> payments(apartmentIds);
            case "vehicles" -> vehicles();
            default -> revenue(apartmentIds, periodId);
        };
    }

    private Map<String, Object> revenue(Set<Long> apartmentIds, Long periodId) {
        List<BillingPeriod> periods = periodRepository.findAll().stream()
                .filter(p -> periodId == null || periodId.equals(p.id))
                .sorted(Comparator.comparing(p -> p.startDate)).toList();
        List<Invoice> invoices = invoiceRepository.findAll().stream()
                .filter(i -> apartmentIds.contains(i.apartmentId))
                .filter(i -> !"CANCELLED".equals(i.status)).toList();
        List<Payment> payments = paymentRepository.findAll().stream()
                .filter(p -> apartmentIds.contains(p.apartmentId)).toList();
        List<Map<String, Object>> rows = new ArrayList<>();
        List<String> labels = new ArrayList<>();
        List<BigDecimal> requiredSeries = new ArrayList<>();
        List<BigDecimal> collectedSeries = new ArrayList<>();
        BigDecimal reqTotal = BigDecimal.ZERO;
        BigDecimal colTotal = BigDecimal.ZERO;
        for (BillingPeriod p : periods) {
            BigDecimal required = invoices.stream().filter(i -> i.periodId.equals(p.id))
                    .map(i -> Common.nz(i.totalAmount)).reduce(BigDecimal.ZERO, BigDecimal::add);
            YearMonth ym = YearMonth.from(p.startDate);
            BigDecimal collected = payments.stream().filter(pay -> YearMonth.from(pay.paidAt).equals(ym))
                    .map(pay -> Common.nz(pay.amount)).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal debt = required.subtract(collected).max(BigDecimal.ZERO);
            double rate = required.signum() == 0 ? 0 : collected.doubleValue() * 100 / required.doubleValue();
            reqTotal = reqTotal.add(required);
            colTotal = colTotal.add(collected);
            labels.add(p.name);
            requiredSeries.add(required);
            collectedSeries.add(collected);
            rows.add(Common.map("period", p.name, "required", required, "collected", collected,
                    "debt", debt, "rate", Math.round(rate * 10.0) / 10.0));
        }
        double totalRate = reqTotal.signum() == 0 ? 0 : colTotal.doubleValue() * 100 / reqTotal.doubleValue();
        return response("Báo cáo thu phí theo tháng",
                List.of(kpi("Tổng cần thu", reqTotal, "currency"), kpi("Tổng đã thu", colTotal, "currency"),
                        kpi("Còn nợ", reqTotal.subtract(colTotal).max(BigDecimal.ZERO), "currency"),
                        kpi("Tỷ lệ thu", BigDecimal.valueOf(Math.round(totalRate * 10) / 10.0), "percent")),
                labels, List.of(series("Cần thu", requiredSeries), series("Đã thu", collectedSeries)),
                List.of(col("period", "Kỳ thanh toán", "text"), col("required", "Cần thu", "currency"),
                        col("collected", "Đã thu", "currency"), col("debt", "Còn nợ", "currency"),
                        col("rate", "Tỷ lệ", "percent")),
                rows);
    }

    private Map<String, Object> debt(Set<Long> apartmentIds) {
        Map<Long, List<Invoice>> byApartment = invoiceRepository.findAll().stream()
                .filter(i -> apartmentIds.contains(i.apartmentId))
                .filter(i -> !"CANCELLED".equals(i.status))
                .filter(i -> Common.nz(i.totalAmount).compareTo(Common.nz(i.paidAmount)) > 0)
                .collect(Collectors.groupingBy(i -> i.apartmentId));
        List<Map<String, Object>> rows = new ArrayList<>();
        BigDecimal totalDebt = BigDecimal.ZERO;
        for (Map.Entry<Long, List<Invoice>> e : byApartment.entrySet()) {
            Apartment a = apartmentRepository.findById(e.getKey()).orElse(null);
            if (a == null) continue;
            Building b = buildingRepository.findById(a.buildingId).orElse(null);
            BigDecimal debt = e.getValue().stream().map(i -> Common.nz(i.totalAmount).subtract(Common.nz(i.paidAmount)))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            Invoice oldest = e.getValue().stream().min(Comparator.comparing(i -> i.dueDate)).orElse(null);
            totalDebt = totalDebt.add(debt);
            rows.add(Common.map("apartment", a.code, "building", b == null ? "" : b.code,
                    "debt", debt, "overdueDays", oldest == null ? 0 : Common.overdueDays(oldest.dueDate),
                    "oldestInvoice", oldest == null ? "" : oldest.code));
        }
        rows.sort(Comparator.comparing((Map<String, Object> r) -> (BigDecimal) r.get("debt")).reversed());
        List<Map<String, Object>> top = rows.stream().limit(8).toList();
        return response("Báo cáo công nợ",
                List.of(kpi("Tổng công nợ", totalDebt, "currency"), kpi("Số căn hộ còn nợ", BigDecimal.valueOf(rows.size()), "number")),
                top.stream().map(r -> String.valueOf(r.get("apartment"))).toList(),
                List.of(series("Công nợ", top.stream().map(r -> (BigDecimal) r.get("debt")).toList())),
                List.of(col("apartment", "Căn hộ", "text"), col("building", "Tòa nhà", "text"),
                        col("debt", "Còn nợ", "currency"), col("overdueDays", "Số ngày quá hạn", "number"),
                        col("oldestInvoice", "Hóa đơn quá hạn lâu nhất", "text")),
                rows);
    }

    private Map<String, Object> occupancy() {
        List<Map<String, Object>> rows = new ArrayList<>();
        List<String> labels = new ArrayList<>();
        List<BigDecimal> rates = new ArrayList<>();
        long totalAll = 0;
        long occupiedAll = 0;
        for (Building b : buildingRepository.findAll().stream().sorted(Comparator.comparing(x -> x.code)).toList()) {
            List<Apartment> apartments = apartmentRepository.findByBuildingId(b.id);
            long occupied = apartments.stream().filter(a -> "OCCUPIED".equals(a.status)).count();
            long vacant = apartments.stream().filter(a -> "VACANT".equals(a.status)).count();
            long maintenance = apartments.stream().filter(a -> "MAINTENANCE".equals(a.status)).count();
            BigDecimal rate = viewService.percent(occupied, apartments.size());
            totalAll += apartments.size();
            occupiedAll += occupied;
            labels.add("Tòa " + b.code);
            rates.add(rate);
            rows.add(Common.map("building", b.name, "total", apartments.size(), "occupied", occupied,
                    "vacant", vacant, "maintenance", maintenance, "rate", rate));
        }
        return response("Báo cáo sử dụng căn hộ",
                List.of(kpi("Tổng căn hộ", BigDecimal.valueOf(totalAll), "number"),
                        kpi("Đang sử dụng", BigDecimal.valueOf(occupiedAll), "number"),
                        kpi("Tỷ lệ sử dụng", viewService.percent(occupiedAll, totalAll), "percent")),
                labels, List.of(series("Tỷ lệ sử dụng", rates)),
                List.of(col("building", "Tòa nhà", "text"), col("total", "Tổng căn hộ", "number"),
                        col("occupied", "Đang sử dụng", "number"), col("vacant", "Trống", "number"),
                        col("maintenance", "Bảo trì", "number"), col("rate", "Tỷ lệ", "percent")),
                rows);
    }

    private Map<String, Object> residents() {
        List<Map<String, Object>> rows = new ArrayList<>();
        List<String> labels = new ArrayList<>();
        List<BigDecimal> counts = new ArrayList<>();
        long total = 0;
        for (Building b : buildingRepository.findAll().stream().sorted(Comparator.comparing(x -> x.code)).toList()) {
            Set<Long> ids = apartmentRepository.findByBuildingId(b.id).stream().map(a -> a.id).collect(Collectors.toSet());
            List<Resident> residents = residentRepository.findAll().stream()
                    .filter(r -> r.apartmentId != null && ids.contains(r.apartmentId)).toList();
            long owners = residents.stream().filter(r -> "OWNER".equals(r.relationship)).count();
            long tenants = residents.stream().filter(r -> "TENANT".equals(r.relationship)).count();
            long members = residents.stream().filter(r -> "MEMBER".equals(r.relationship)).count();
            long active = residents.stream().filter(r -> "ACTIVE".equals(r.status)).count();
            long inactive = residents.size() - active;
            total += residents.size();
            labels.add("Tòa " + b.code);
            counts.add(BigDecimal.valueOf(residents.size()));
            rows.add(Common.map("building", b.name, "total", residents.size(), "owners", owners,
                    "tenants", tenants, "members", members, "active", active, "inactive", inactive));
        }
        return response("Báo cáo cư dân",
                List.of(kpi("Tổng cư dân", BigDecimal.valueOf(total), "number"),
                        kpi("Đang cư trú", BigDecimal.valueOf(residentRepository.countByStatus("ACTIVE")), "number")),
                labels, List.of(series("Số cư dân", counts)),
                List.of(col("building", "Tòa nhà", "text"), col("total", "Tổng", "number"),
                        col("owners", "Chủ sở hữu", "number"), col("tenants", "Người thuê", "number"),
                        col("members", "Thành viên", "number"), col("active", "Đang cư trú", "number"),
                        col("inactive", "Ngừng cư trú", "number")),
                rows);
    }

    private Map<String, Object> requests(Set<Long> apartmentIds) {
        List<MaintenanceRequest> requests = requestRepository.findAll().stream()
                .filter(r -> r.apartmentId == null || apartmentIds.contains(r.apartmentId)).toList();
        Map<String, List<MaintenanceRequest>> byCategory = requests.stream()
                .collect(Collectors.groupingBy(r -> r.category));
        List<Map<String, Object>> rows = new ArrayList<>();
        List<String> labels = new ArrayList<>();
        List<BigDecimal> counts = new ArrayList<>();
        for (Map.Entry<String, List<MaintenanceRequest>> e : byCategory.entrySet()) {
            long completed = e.getValue().stream().filter(r -> "COMPLETED".equals(r.status)).count();
            long processing = e.getValue().stream().filter(r -> List.of("RECEIVED", "PROCESSING").contains(r.status)).count();
            double avgHours = e.getValue().stream()
                    .filter(r -> r.completedAt != null)
                    .mapToLong(r -> Duration.between(r.createdAt, r.completedAt).toHours())
                    .average().orElse(0);
            labels.add(e.getKey());
            counts.add(BigDecimal.valueOf(e.getValue().size()));
            rows.add(Common.map("category", e.getKey(), "total", e.getValue().size(),
                    "completed", completed, "processing", processing,
                    "avgHours", BigDecimal.valueOf(Math.round(avgHours * 10.0) / 10.0)));
        }
        long completed = requests.stream().filter(r -> "COMPLETED".equals(r.status)).count();
        BigDecimal rate = viewService.percent(completed, requests.size());
        return response("Báo cáo sự cố và yêu cầu sửa chữa",
                List.of(kpi("Tổng yêu cầu", BigDecimal.valueOf(requests.size()), "number"),
                        kpi("Đã hoàn thành", BigDecimal.valueOf(completed), "number"),
                        kpi("Tỷ lệ hoàn thành", rate, "percent")),
                labels, List.of(series("Số yêu cầu", counts)),
                List.of(col("category", "Loại sự cố", "text"), col("total", "Tổng", "number"),
                        col("completed", "Hoàn thành", "number"), col("processing", "Đang xử lý", "number"),
                        col("avgHours", "Giờ xử lý TB", "number")),
                rows);
    }

    private Map<String, Object> maintenance(Long buildingId) {
        List<Facility> facilities = buildingId == null ? facilityRepository.findAll()
                : facilityRepository.findByBuildingId(buildingId);
        List<Map<String, Object>> rows = new ArrayList<>();
        List<String> labels = new ArrayList<>();
        List<BigDecimal> costs = new ArrayList<>();
        BigDecimal totalCost = BigDecimal.ZERO;
        for (Facility f : facilities) {
            Building b = buildingRepository.findById(f.buildingId).orElse(null);
            List<MaintenanceSchedule> schedules = scheduleRepository.findByFacilityIdOrderByScheduledAtDesc(f.id);
            long completed = schedules.stream().filter(s -> "COMPLETED".equals(s.status)).count();
            long scheduled = schedules.stream().filter(s -> "SCHEDULED".equals(s.status)).count();
            BigDecimal cost = schedules.stream().map(s -> Common.nz(s.cost)).reduce(BigDecimal.ZERO, BigDecimal::add);
            totalCost = totalCost.add(cost);
            if (cost.signum() > 0) {
                labels.add(f.code);
                costs.add(cost);
            }
            rows.add(Common.map("code", f.code, "name", f.name, "building", b == null ? "" : b.code,
                    "status", f.status, "nextMaintenance", f.nextMaintenanceAt,
                    "completed", completed, "scheduled", scheduled, "cost", cost));
        }
        return response("Báo cáo bảo trì tài sản",
                List.of(kpi("Tổng tài sản", BigDecimal.valueOf(facilities.size()), "number"),
                        kpi("Tổng chi phí bảo trì", totalCost, "currency")),
                labels, List.of(series("Chi phí", costs)),
                List.of(col("code", "Mã tài sản", "text"), col("name", "Tên thiết bị", "text"),
                        col("building", "Tòa nhà", "text"), col("status", "Trạng thái", "text"),
                        col("nextMaintenance", "Bảo trì tiếp theo", "date"),
                        col("completed", "Đã hoàn thành", "number"), col("scheduled", "Đã lên lịch", "number"),
                        col("cost", "Chi phí", "currency")),
                rows);
    }

    private Map<String, Object> payments(Set<Long> apartmentIds) {
        List<Payment> payments = paymentRepository.findAll().stream()
                .filter(p -> apartmentIds.contains(p.apartmentId))
                .sorted(Comparator.comparing((Payment p) -> p.paidAt).reversed()).toList();
        Map<String, BigDecimal> byMethod = new LinkedHashMap<>();
        for (Payment p : payments) {
            byMethod.merge(p.method, Common.nz(p.amount), BigDecimal::add);
        }
        List<Map<String, Object>> rows = payments.stream().limit(300).map(p -> {
            Invoice i = invoiceRepository.findById(p.invoiceId).orElse(null);
            Apartment a = apartmentRepository.findById(p.apartmentId).orElse(null);
            return Common.map("code", p.code, "invoice", i == null ? "" : i.code,
                    "apartment", a == null ? "" : a.code, "amount", p.amount,
                    "method", p.method, "paidAt", p.paidAt, "recordedBy", p.recordedBy);
        }).toList();
        BigDecimal total = payments.stream().map(p -> Common.nz(p.amount)).reduce(BigDecimal.ZERO, BigDecimal::add);
        return response("Báo cáo giao dịch thanh toán",
                List.of(kpi("Tổng giao dịch", BigDecimal.valueOf(payments.size()), "number"),
                        kpi("Tổng tiền thu", total, "currency")),
                new ArrayList<>(byMethod.keySet()),
                List.of(series("Số tiền", new ArrayList<>(byMethod.values()))),
                List.of(col("code", "Mã giao dịch", "text"), col("invoice", "Hóa đơn", "text"),
                        col("apartment", "Căn hộ", "text"), col("amount", "Số tiền", "currency"),
                        col("method", "Phương thức", "text"), col("paidAt", "Thời gian", "datetime"),
                        col("recordedBy", "Người ghi nhận", "text")),
                rows);
    }

    private Map<String, Object> vehicles() {
        List<Map<String, Object>> rows = new ArrayList<>();
        List<String> labels = new ArrayList<>();
        List<BigDecimal> motorbikes = new ArrayList<>();
        List<BigDecimal> cars = new ArrayList<>();
        for (Building b : buildingRepository.findAll().stream().sorted(Comparator.comparing(x -> x.code)).toList()) {
            Set<Long> ids = apartmentRepository.findByBuildingId(b.id).stream().map(a -> a.id).collect(Collectors.toSet());
            List<Vehicle> list = vehicleRepository.findAll().stream()
                    .filter(v -> ids.contains(v.apartmentId)).toList();
            long moto = list.stream().filter(v -> "MOTORBIKE".equals(v.vehicleType)).count();
            long car = list.stream().filter(v -> "CAR".equals(v.vehicleType)).count();
            long active = list.stream().filter(v -> "ACTIVE".equals(v.status)).count();
            labels.add("Tòa " + b.code);
            motorbikes.add(BigDecimal.valueOf(moto));
            cars.add(BigDecimal.valueOf(car));
            rows.add(Common.map("building", b.name, "total", list.size(), "motorbike", moto,
                    "car", car, "active", active, "inactive", list.size() - active));
        }
        return response("Báo cáo phương tiện",
                List.of(kpi("Tổng phương tiện", BigDecimal.valueOf(vehicleRepository.count()), "number")),
                labels, List.of(series("Xe máy", motorbikes), series("Ô tô", cars)),
                List.of(col("building", "Tòa nhà", "text"), col("total", "Tổng", "number"),
                        col("motorbike", "Xe máy", "number"), col("car", "Ô tô", "number"),
                        col("active", "Đang hoạt động", "number"), col("inactive", "Ngừng", "number")),
                rows);
    }

    private Map<String, Object> response(String title, List<Map<String, Object>> kpis,
                                         List<String> labels, List<Map<String, Object>> series,
                                         List<Map<String, Object>> columns, List<Map<String, Object>> rows) {
        return Common.map("title", title, "kpis", kpis, "chart",
                Common.map("labels", labels, "series", series), "columns", columns, "rows", rows);
    }

    private Map<String, Object> kpi(String label, Object value, String type) {
        return Common.map("label", label, "value", value, "type", type);
    }

    private Map<String, Object> series(String name, List<BigDecimal> data) {
        return Common.map("name", name, "data", data);
    }

    private Map<String, Object> col(String key, String label, String type) {
        return Common.map("key", key, "label", label, "type", type);
    }
}
