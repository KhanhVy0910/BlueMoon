package com.bluemoon.seed;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Component
public class DataSeeder implements CommandLineRunner {
    private static final String[] LAST_NAMES = {"Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Vũ", "Đặng", "Bùi", "Đỗ", "Ngô", "Dương", "Lý"};
    private static final String[] MIDDLE_NAMES = {"Văn", "Thị", "Minh", "Quốc", "Thu", "Ngọc", "Hoàng", "Đức", "Thanh", "Gia", "Khánh", "Bảo"};
    private static final String[] GIVEN_NAMES = {"An", "Bình", "Châu", "Dũng", "Hà", "Hải", "Hiếu", "Hoa", "Hùng", "Lan", "Linh", "Long", "Mai", "Nam", "Nga", "Nhung", "Phong", "Phương", "Quân", "Sơn", "Tâm", "Thảo", "Thắng", "Trang", "Trung", "Tuấn", "Vy", "Yến"};
    private static final String[] TECHNICIANS = {"Phạm Văn Hùng", "Nguyễn Đức Thắng", "Trần Quốc Cường"};

    @Value("${bluemoon.seed.enabled:true}")
    private boolean seedEnabled;

    @Autowired private UserAccountRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private RolePermissionRepository rolePermissionRepository;
    @Autowired private AuditLogRepository auditLogRepository;
    @Autowired private BuildingRepository buildingRepository;
    @Autowired private FloorRepository floorRepository;
    @Autowired private ApartmentRepository apartmentRepository;
    @Autowired private ResidentRepository residentRepository;
    @Autowired private FeeTypeRepository feeTypeRepository;
    @Autowired private BillingPeriodRepository periodRepository;
    @Autowired private MeterReadingRepository meterReadingRepository;
    @Autowired private InvoiceRepository invoiceRepository;
    @Autowired private InvoiceItemRepository invoiceItemRepository;
    @Autowired private PaymentRepository paymentRepository;
    @Autowired private MaintenanceRequestRepository requestRepository;
    @Autowired private RequestCommentRepository commentRepository;
    @Autowired private AnnouncementRepository announcementRepository;
    @Autowired private AnnouncementReadRepository announcementReadRepository;
    @Autowired private VehicleRepository vehicleRepository;
    @Autowired private VisitorRepository visitorRepository;
    @Autowired private FacilityRepository facilityRepository;
    @Autowired private MaintenanceScheduleRepository scheduleRepository;
    @Autowired private FeedbackRepository feedbackRepository;
    @Autowired private RentalContractRepository contractRepository;
    @Autowired private SettingRepository settingRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    private final Random random = new Random(20261028);
    private final Map<String, Apartment> apartmentByCode = new HashMap<>();
    private final Map<Long, Resident> ownerByApartment = new HashMap<>();
    private final Map<String, MeterReading> readingMap = new HashMap<>();
    private final Map<Long, int[]> vehicleCounts = new HashMap<>();
    private Resident mainResident;

    @Override
    public void run(String... args) {
        if (!seedEnabled) {
            return;
        }
        if (buildingRepository.count() > 0) {
            seedRentalContracts();
            return;
        }
        seedRolesAndPermissions();
        seedBuildingsAndApartments();
        seedResidents();
        seedUsers();
        seedFeeTypes();
        List<BillingPeriod> periods = seedPeriods();
        seedVehicles();
        seedMeterReadings(periods);
        seedInvoicesAndPayments(periods);
        seedRequests();
        seedAnnouncements();
        seedVisitors();
        seedFacilities();
        seedFeedbacks();
        seedSettings();
        seedAuditLogs();
        seedRentalContracts();
    }

    private void seedRentalContracts() {
        if (contractRepository.count() > 0) {
            return;
        }
        List<Resident> tenants = residentRepository.findAll().stream()
                .filter(r -> "TENANT".equals(r.relationship) && r.apartmentId != null)
                .limit(24)
                .toList();
        for (Resident tenant : tenants) {
            Apartment apartment = apartmentRepository.findById(tenant.apartmentId).orElse(null);
            if (apartment == null) continue;
            RentalContract c = new RentalContract();
            c.apartmentId = apartment.id;
            c.residentId = tenant.id;
            LocalDate start = tenant.startDate == null ? LocalDate.now().minusMonths(8) : tenant.startDate;
            c.startDate = start;
            c.endDate = tenant.endDate != null ? tenant.endDate : start.plusMonths(12);
            c.rentAmount = BigDecimal.valueOf(6_000_000L + Math.round(apartment.area.doubleValue()) * 45_000L);
            c.deposit = c.rentAmount.multiply(BigDecimal.valueOf(2));
            c.status = c.endDate.isBefore(LocalDate.now()) ? "EXPIRED" : "ACTIVE";
            c.note = "Hợp đồng thuê căn hộ " + apartment.code;
            c.createdAt = LocalDateTime.now();
            contractRepository.save(c);
        }
    }

    private void seedRolesAndPermissions() {
        String[][] roles = {
                {"ADMIN", "Quản trị viên", "Toàn quyền quản trị hệ thống Blue Moon"},
                {"MANAGER", "Ban quản lý", "Điều hành chung cư, căn hộ, cư dân và dịch vụ"},
                {"ACCOUNTANT", "Kế toán", "Phụ trách danh mục phí, hóa đơn, thanh toán và công nợ"},
                {"TECHNICIAN", "Nhân viên kỹ thuật", "Xử lý sự cố, bảo trì thiết bị và ghi nhận vật tư"},
                {"SECURITY", "Lễ tân / Bảo vệ", "Quản lý khách ra vào và an ninh tòa nhà"},
                {"RESIDENT", "Cư dân", "Sử dụng cổng cư dân và các dịch vụ của chung cư"}
        };
        for (String[] r : roles) {
            Role role = new Role();
            role.code = r[0];
            role.name = r[1];
            role.description = r[2];
            roleRepository.save(role);
        }

        String[][] modules = {
                {"dashboard", "Tổng quan"}, {"property", "Mặt bằng"}, {"residents", "Cư dân"},
                {"finance", "Tài chính"}, {"requests", "Phản ánh & sửa chữa"}, {"announcements", "Thông báo"},
                {"feedback", "Đánh giá dịch vụ"}, {"vehicles", "Phương tiện"}, {"visitors", "Khách ra vào"},
                {"facilities", "Tài sản & thiết bị"}, {"maintenance", "Lịch bảo trì"}, {"reports", "Báo cáo"},
                {"users", "Tài khoản"}, {"roles", "Vai trò"}, {"audit", "Nhật ký"}, {"settings", "Cài đặt"}
        };

        for (String[] m : modules) {
            String module = m[0];
            addPermission("ADMIN", module, true, true, true, true, true);
            boolean manager = !module.equals("users") && !module.equals("roles") && !module.equals("audit") && !module.equals("settings");
            addPermission("MANAGER", module, manager, manager, manager, false, !module.equals("dashboard") && manager);
            boolean accountant = List.of("dashboard", "finance", "reports", "residents", "property").contains(module);
            addPermission("ACCOUNTANT", module, accountant, accountant, accountant, false, module.equals("finance"));
            boolean tech = List.of("dashboard", "requests", "facilities", "maintenance").contains(module);
            addPermission("TECHNICIAN", module, tech, tech, tech, false, false);
            boolean security = List.of("dashboard", "visitors", "vehicles", "announcements").contains(module);
            addPermission("SECURITY", module, security, security, security, false, false);
            boolean resident = List.of("dashboard", "requests", "announcements", "vehicles", "visitors", "feedback").contains(module);
            addPermission("RESIDENT", module, resident, resident, resident, false, false);
        }
    }

    private void addPermission(String role, String module, boolean view, boolean create, boolean edit, boolean delete, boolean approve) {
        RolePermission p = new RolePermission();
        p.roleCode = role;
        p.module = module;
        p.canView = view;
        p.canCreate = create;
        p.canEdit = edit;
        p.canDelete = delete;
        p.canApprove = approve;
        rolePermissionRepository.save(p);
    }

    private void seedBuildingsAndApartments() {
        String[][] data = {
                {"A", "Blue Moon Alpha", "18 Phạm Hùng, Nam Từ Liêm, Hà Nội"},
                {"B", "Blue Moon Beta", "18 Phạm Hùng, Nam Từ Liêm, Hà Nội"},
                {"C", "Blue Moon Gamma", "18 Phạm Hùng, Nam Từ Liêm, Hà Nội"}
        };
        int globalIndex = 0;
        for (String[] b : data) {
            Building building = new Building();
            building.code = b[0];
            building.name = b[1];
            building.address = b[2];
            building.status = "ACTIVE";
            buildingRepository.save(building);

            for (int floorNo = 1; floorNo <= 12; floorNo++) {
                Floor floor = new Floor();
                floor.buildingId = building.id;
                floor.floorNumber = floorNo;
                floor.name = "Tầng " + floorNo;
                floor.status = "ACTIVE";
                floorRepository.save(floor);

                for (int unit = 1; unit <= 10; unit++) {
                    String code = building.code + "-" + floorNo + String.format("%02d", unit);
                    Apartment apartment = new Apartment();
                    apartment.code = code;
                    apartment.buildingId = building.id;
                    apartment.floorId = floor.id;
                    apartment.type = unit <= 3 ? "Studio" : unit <= 7 ? "2 phòng ngủ" : unit <= 9 ? "3 phòng ngủ" : "Penthouse";
                    apartment.area = unit <= 3 ? BigDecimal.valueOf(45 + random.nextInt(8))
                            : unit <= 7 ? BigDecimal.valueOf(68 + random.nextInt(15))
                            : unit <= 9 ? BigDecimal.valueOf(92 + random.nextInt(17))
                            : BigDecimal.valueOf(135 + random.nextInt(26));
                    if (globalIndex % 37 == 0) {
                        apartment.status = "MAINTENANCE";
                    } else if (globalIndex % 23 == 0) {
                        apartment.status = "VACANT";
                    } else {
                        apartment.status = "OCCUPIED";
                    }
                    apartment.createdAt = LocalDateTime.now().minusDays(500L + random.nextInt(400));
                    apartmentRepository.save(apartment);
                    apartmentByCode.put(code, apartment);
                    globalIndex++;
                }
            }
        }
    }

    private void seedResidents() {
        List<Resident> residents = new ArrayList<>();
        int seq = 1;
        for (Apartment apartment : apartmentByCode.values()) {
            if (!"OCCUPIED".equals(apartment.status)) {
                continue;
            }
            boolean isMain = "A-1205".equals(apartment.code);
            Resident owner = resident(seq++, isMain ? "Nguyễn Minh Anh" : personName(),
                    isMain ? "0901234567" : phone(), isMain ? "minhanh@bluemoon.vn" : "owner" + seq + "@bluemoon.vn",
                    apartment.id, "OWNER", LocalDate.now().minusMonths(8 + random.nextInt(60)), "ACTIVE");
            residents.add(owner);
            ownerByApartment.put(apartment.id, owner);
            if (isMain) {
                mainResident = owner;
            }
            if (seq % 6 == 0) {
                residents.add(resident(seq++, personName(), phone(), "tenant" + seq + "@bluemoon.vn",
                        apartment.id, "TENANT", LocalDate.now().minusMonths(2 + random.nextInt(16)), "ACTIVE"));
            }
            if (seq % 4 == 0) {
                residents.add(resident(seq++, personName(), phone(), "member" + seq + "@bluemoon.vn",
                        apartment.id, "MEMBER", LocalDate.now().minusMonths(6 + random.nextInt(30)), "ACTIVE"));
            }
        }
        residentRepository.saveAll(residents);
        for (Apartment apartment : apartmentByCode.values()) {
            Resident owner = ownerByApartment.get(apartment.id);
            if (owner != null) {
                apartment.ownerId = owner.id;
            }
        }
        apartmentRepository.saveAll(apartmentByCode.values());
    }

    private Resident resident(int seq, String name, String phone, String email, Long apartmentId,
                              String relationship, LocalDate startDate, String status) {
        Resident r = new Resident();
        r.code = "R-" + String.format("%04d", seq);
        r.fullName = name;
        r.phone = phone;
        r.email = email;
        r.apartmentId = apartmentId;
        r.relationship = relationship;
        r.startDate = startDate;
        r.status = status;
        r.createdAt = startDate.atStartOfDay();
        return r;
    }

    private void seedUsers() {
        String password = passwordEncoder.encode("123456");
        user("admin", "admin@bluemoon.vn", "Nguyễn Hoàng Minh", "0911000001", "ADMIN", "Ban quản trị", null, password);
        user("manager", "manager@bluemoon.vn", "Trần Thu Hà", "0911000002", "MANAGER", "Ban quản lý", null, password);
        user("ketoan", "ketoan@bluemoon.vn", "Lê Thị Mai", "0911000003", "ACCOUNTANT", "Phòng kế toán", null, password);
        user("kythuat", "kythuat@bluemoon.vn", "Phạm Văn Hùng", "0911000004", "TECHNICIAN", "Bộ phận kỹ thuật", null, password);
        user("baove", "baove@bluemoon.vn", "Đỗ Quốc Bảo", "0911000005", "SECURITY", "Lễ tân & bảo vệ", null, password);
        if (mainResident != null) {
            user("resident", "resident@bluemoon.vn", mainResident.fullName, mainResident.phone,
                    "RESIDENT", "Cư dân " + apartmentByCode.get("A-1205").code, mainResident.id, password);
        }
    }

    private void user(String username, String email, String fullName, String phone, String role,
                      String department, Long residentId, String password) {
        UserAccount u = new UserAccount();
        u.username = username;
        u.email = email;
        u.passwordHash = password;
        u.fullName = fullName;
        u.phone = phone;
        u.role = role;
        u.department = department;
        u.status = "ACTIVE";
        u.residentId = residentId;
        u.createdAt = LocalDateTime.now().minusMonths(10);
        u.lastLoginAt = LocalDateTime.now().minusHours(2);
        userRepository.save(u);
    }

    private void seedFeeTypes() {
        fee("FEE-MGMT", "Phí quản lý", "SERVICE", "m²", "AREA", 8000, LocalDate.of(2025, 1, 1));
        fee("FEE-ELECTRIC", "Tiền điện", "UTILITY", "kWh", "METER", 3500, LocalDate.of(2025, 1, 1));
        fee("FEE-WATER", "Tiền nước", "UTILITY", "m³", "METER", 12000, LocalDate.of(2025, 1, 1));
        fee("FEE-MOTO", "Phí gửi xe máy", "PARKING", "xe/tháng", "QUANTITY", 120000, LocalDate.of(2025, 1, 1));
        fee("FEE-CAR", "Phí gửi ô tô", "PARKING", "xe/tháng", "QUANTITY", 1200000, LocalDate.of(2025, 1, 1));
        fee("FEE-SERVICE", "Phí dịch vụ chung", "SERVICE", "tháng", "FIXED", 150000, LocalDate.of(2025, 1, 1));
    }

    private void fee(String code, String name, String category, String unit, String formula, double price, LocalDate start) {
        FeeType f = new FeeType();
        f.code = code;
        f.name = name;
        f.category = category;
        f.unit = unit;
        f.formula = formula;
        f.unitPrice = money(price);
        f.startDate = start;
        f.status = "ACTIVE";
        feeTypeRepository.save(f);
    }

    private List<BillingPeriod> seedPeriods() {
        List<BillingPeriod> periods = new ArrayList<>();
        for (int i = 0; i < 6; i++) {
            YearMonth ym = YearMonth.of(2026, 5 + i);
            BillingPeriod p = new BillingPeriod();
            p.code = ym.format(DateTimeFormatter.ofPattern("yyyyMM"));
            p.name = "Tháng " + ym.format(DateTimeFormatter.ofPattern("MM/yyyy"));
            p.startDate = ym.atDay(1);
            p.endDate = ym.atEndOfMonth();
            p.status = i == 5 ? "OPEN" : "CLOSED";
            periods.add(periodRepository.save(p));
        }
        return periods;
    }

    private void seedVehicles() {
        int seq = 1;
        for (Apartment apartment : apartmentByCode.values()) {
            if (!"OCCUPIED".equals(apartment.status)) {
                continue;
            }
            Resident owner = ownerByApartment.get(apartment.id);
            String ownerName = owner == null ? "Cư dân" : owner.fullName;
            int motorbikes = 1 + (random.nextInt(100) < 35 ? 1 : 0);
            boolean car = random.nextInt(100) < 14;
            if ("A-1205".equals(apartment.code)) {
                motorbikes = 2;
                car = true;
            }
            for (int i = 0; i < motorbikes; i++) {
                vehicle(seq++, apartment, ownerName, "MOTORBIKE");
            }
            if (car) {
                vehicle(seq++, apartment, ownerName, "CAR");
            }
        }
        List<Vehicle> vehicles = vehicleRepository.findAll();
        for (Vehicle v : vehicles) {
            int[] counts = vehicleCounts.computeIfAbsent(v.apartmentId, k -> new int[2]);
            if ("MOTORBIKE".equals(v.vehicleType) && "ACTIVE".equals(v.status)) counts[0]++;
            if ("CAR".equals(v.vehicleType) && "ACTIVE".equals(v.status)) counts[1]++;
        }
    }

    private void vehicle(int seq, Apartment apartment, String ownerName, String type) {
        Vehicle v = new Vehicle();
        v.plateNumber = (type.equals("CAR") ? "30A-" : "29B-") + String.format("%05d", seq);
        v.vehicleType = type;
        v.apartmentId = apartment.id;
        v.ownerName = ownerName;
        v.cardCode = "CARD-" + String.format("%04d", seq);
        v.slot = (type.equals("CAR") ? "B1-C" : "B1-M") + String.format("%03d", seq);
        v.registeredAt = LocalDate.now().minusMonths(1 + random.nextInt(24));
        v.status = random.nextInt(100) < 4 ? "INACTIVE" : "ACTIVE";
        vehicleRepository.save(v);
    }

    private void seedMeterReadings(List<BillingPeriod> periods) {
        List<MeterReading> readings = new ArrayList<>();
        for (Apartment apartment : apartmentByCode.values()) {
            double electric = 1200 + random.nextInt(1800);
            double water = 120 + random.nextInt(320);
            for (int i = 0; i < periods.size(); i++) {
                BillingPeriod period = periods.get(i);
                double electricUsage = 70 + random.nextInt(220);
                double waterUsage = 5 + random.nextInt(28);
                MeterReading e = reading(apartment, period, "ELECTRIC", electric, electric + electricUsage, i == 5);
                MeterReading w = reading(apartment, period, "WATER", water, water + waterUsage, i == 5);
                readings.add(e);
                readings.add(w);
                readingMap.put(key(apartment.id, period.id, "ELECTRIC"), e);
                readingMap.put(key(apartment.id, period.id, "WATER"), w);
                electric += electricUsage;
                water += waterUsage;
            }
        }
        meterReadingRepository.saveAll(readings);
    }

    private MeterReading reading(Apartment apartment, BillingPeriod period, String type,
                                 double previous, double current, boolean lastPeriod) {
        MeterReading m = new MeterReading();
        m.apartmentId = apartment.id;
        m.periodId = period.id;
        m.meterType = type;
        m.previousValue = BigDecimal.valueOf(previous).setScale(2, RoundingMode.HALF_UP);
        m.currentValue = BigDecimal.valueOf(current).setScale(2, RoundingMode.HALF_UP);
        m.recordedBy = "Ban quản lý";
        m.recordedAt = period.startDate.plusDays(3).atTime(9, 0);
        m.status = lastPeriod && random.nextInt(100) < 8 ? "WARNING" : "VERIFIED";
        return m;
    }

    private String key(Long apartmentId, Long periodId, String type) {
        return apartmentId + ":" + periodId + ":" + type;
    }

    private void seedInvoicesAndPayments(List<BillingPeriod> periods) {
        FeeType management = feeTypeRepository.findByCode("FEE-MGMT").orElseThrow();
        FeeType electric = feeTypeRepository.findByCode("FEE-ELECTRIC").orElseThrow();
        FeeType water = feeTypeRepository.findByCode("FEE-WATER").orElseThrow();
        FeeType moto = feeTypeRepository.findByCode("FEE-MOTO").orElseThrow();
        FeeType car = feeTypeRepository.findByCode("FEE-CAR").orElseThrow();
        FeeType service = feeTypeRepository.findByCode("FEE-SERVICE").orElseThrow();

        List<Invoice> allInvoices = new ArrayList<>();
        for (BillingPeriod period : periods) {
            List<Invoice> periodInvoices = new ArrayList<>();
            List<InvoiceItem> periodItems = new ArrayList<>();
            for (Apartment apartment : apartmentByCode.values()) {
                if (!"OCCUPIED".equals(apartment.status)) {
                    continue;
                }
                Invoice invoice = new Invoice();
                invoice.code = "INV-" + period.code + "-" + apartment.code;
                invoice.apartmentId = apartment.id;
                invoice.periodId = period.id;
                invoice.issuedAt = period.startDate.plusDays(4).atTime(10, 0);
                invoice.dueDate = period.endDate.plusDays(15);
                invoice.status = "ISSUED";
                invoice.totalAmount = BigDecimal.ZERO;
                invoice.paidAmount = BigDecimal.ZERO;
                periodInvoices.add(invoice);
                allInvoices.add(invoice);

                MeterReading e = readingMap.get(key(apartment.id, period.id, "ELECTRIC"));
                MeterReading w = readingMap.get(key(apartment.id, period.id, "WATER"));
                int[] counts = vehicleCounts.getOrDefault(apartment.id, new int[2]);
                String suffix = period.name.toLowerCase();
                periodItems.add(item(null, management.id, "Phí quản lý " + suffix + " (" + apartment.area + " m²)",
                        apartment.area, management.unitPrice));
                periodItems.add(item(null, electric.id, "Tiền điện " + suffix + " (" + e.currentValue.subtract(e.previousValue) + " kWh)",
                        e.currentValue.subtract(e.previousValue), electric.unitPrice));
                periodItems.add(item(null, water.id, "Tiền nước " + suffix + " (" + w.currentValue.subtract(w.previousValue) + " m³)",
                        w.currentValue.subtract(w.previousValue), water.unitPrice));
                if (counts[0] > 0) {
                    periodItems.add(item(null, moto.id, "Phí gửi xe máy " + suffix + " (" + counts[0] + " xe)",
                            BigDecimal.valueOf(counts[0]), moto.unitPrice));
                }
                if (counts[1] > 0) {
                    periodItems.add(item(null, car.id, "Phí gửi ô tô " + suffix + " (" + counts[1] + " xe)",
                            BigDecimal.valueOf(counts[1]), car.unitPrice));
                }
                periodItems.add(item(null, service.id, "Phí dịch vụ chung " + suffix,
                        BigDecimal.ONE, service.unitPrice));
            }
            invoiceRepository.saveAll(periodInvoices);
            BigDecimal[] totals = new BigDecimal[periodInvoices.size()];
            Arrays.fill(totals, BigDecimal.ZERO);
            Map<Long, Integer> indexById = new HashMap<>();
            for (int i = 0; i < periodInvoices.size(); i++) {
                indexById.put(periodInvoices.get(i).id, i);
            }
            for (InvoiceItem it : periodItems) {
                // Items are matched to invoices in insertion order in groups; assign invoice below.
            }
            assignInvoiceItems(periodInvoices, periodItems, totals);
            for (int i = 0; i < periodInvoices.size(); i++) {
                periodInvoices.get(i).totalAmount = totals[i];
            }
            invoiceRepository.saveAll(periodInvoices);
            invoiceItemRepository.saveAll(periodItems);
        }
        seedPayments(allInvoices, periods);
    }

    private InvoiceItem item(Long invoiceId, Long feeTypeId, String description, BigDecimal quantity, BigDecimal unitPrice) {
        InvoiceItem it = new InvoiceItem();
        it.invoiceId = invoiceId;
        it.feeTypeId = feeTypeId;
        it.description = description;
        it.quantity = quantity;
        it.unitPrice = unitPrice;
        it.amount = quantity.multiply(unitPrice).setScale(2, RoundingMode.HALF_UP);
        return it;
    }

    private void assignInvoiceItems(List<Invoice> invoices, List<InvoiceItem> items, BigDecimal[] totals) {
        int idx = 0;
        int itemGroups = 0;
        for (int i = 0; i < items.size(); i++) {
            if (i > 0 && items.get(i).feeTypeId != null && items.get(i - 1).feeTypeId != null
                    && items.get(i).feeTypeId < items.get(i - 1).feeTypeId) {
                itemGroups++;
            }
        }
        // Each invoice has at least 4 items; assign sequentially based on invoice codes' grouping.
        for (Invoice inv : invoices) {
            // number of items for this invoice determined by presence of parking fees
            int count = 4;
            String suffix = "";
            // We recompute using item descriptions; simpler: items are stored in exact invoice order.
        }
        // Rebuild assignment by walking items and detecting new invoice via management fee
        int invoiceIndex = -1;
        for (InvoiceItem it : items) {
            if (it.description.startsWith("Phí quản lý")) {
                invoiceIndex++;
            }
            if (invoiceIndex < 0 || invoiceIndex >= invoices.size()) {
                continue;
            }
            Invoice inv = invoices.get(invoiceIndex);
            it.invoiceId = inv.id;
            totals[invoiceIndex] = totals[invoiceIndex].add(it.amount);
        }
    }

    private void seedPayments(List<Invoice> invoices, List<BillingPeriod> periods) {
        Map<Long, BillingPeriod> periodById = new HashMap<>();
        for (BillingPeriod p : periods) periodById.put(p.id, p);
        int seq = 1;
        List<Payment> payments = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();
        for (Invoice invoice : invoices) {
            int month = invoice.issuedAt.getMonthValue();
            boolean isCurrent = month >= 10;
            int roll = random.nextInt(100);
            BigDecimal amount;
            String status;
            if (!isCurrent && roll < 86 || isCurrent && roll < 56) {
                amount = invoice.totalAmount;
                status = "PAID";
            } else if (!isCurrent && roll < 94 || isCurrent && roll < 78) {
                double ratio = 0.3 + random.nextDouble() * 0.4;
                amount = invoice.totalAmount.multiply(BigDecimal.valueOf(ratio)).setScale(0, RoundingMode.HALF_UP);
                status = "PARTIALLY_PAID";
            } else {
                invoice.status = invoice.dueDate.isBefore(LocalDate.now()) ? "OVERDUE" : "ISSUED";
                continue;
            }
            Payment p = new Payment();
            p.code = "PAY-2026-" + String.format("%05d", seq++);
            p.invoiceId = invoice.id;
            p.apartmentId = invoice.apartmentId;
            p.amount = amount;
            p.method = new String[]{"CASH", "BANK_TRANSFER", "MOMO"}[random.nextInt(3)];
            LocalDateTime paidAt = invoice.issuedAt.plusDays(1 + random.nextInt(18));
            if (paidAt.isAfter(now)) paidAt = now.minusHours(2);
            p.paidAt = paidAt;
            p.recordedBy = random.nextBoolean() ? "Lê Thị Mai" : "Nguyễn Hoàng Minh";
            p.status = "CONFIRMED";
            p.note = "Thanh toán " + invoice.code;
            payments.add(p);
            invoice.paidAmount = invoice.paidAmount.add(amount);
            invoice.status = status;
        }
        paymentRepository.saveAll(payments);
        invoiceRepository.saveAll(invoices);
    }

    private void seedRequests() {
        String[] categories = {"Điện", "Nước", "Thang máy", "Vệ sinh", "An ninh", "Điều hòa", "Khác"};
        String[] priorities = {"LOW", "NORMAL", "HIGH", "URGENT"};
        String[] statuses = {"NEW", "RECEIVED", "PROCESSING", "COMPLETED", "PAUSED"};
        List<MaintenanceRequest> requests = new ArrayList<>();
        String[] titles = {
                "Rò rỉ nước tại nhà vệ sinh", "Đèn hành lang không sáng", "Thang máy dừng bất thường",
                "Điều hòa không mát", "Vệ sinh khu vực rác chưa đúng giờ", "Cửa ra vào bị kẹt",
                "Mất nước cục bộ", "Chập điện ổ cắm phòng khách", "Camera hành lang bị mất tín hiệu",
                "Bồn cầu bị tắc", "Cảm biến báo cháy kêu liên tục", "Kính cửa sổ bị nứt",
                "Khóa cửa thông minh không nhận vân tay", "Nước nóng không hoạt động", "Tiếng ồn từ căn hộ tầng trên"
        };
        for (int i = 0; i < 26; i++) {
            boolean main = i < 2;
            Apartment apartment = main ? apartmentByCode.get("A-1205") : randomApartment();
            Resident owner = ownerByApartment.get(apartment.id);
            MaintenanceRequest r = new MaintenanceRequest();
            r.code = "REQ-2026-" + String.format("%04d", i + 1);
            r.title = main ? (i == 0 ? "Rò rỉ nước tại nhà vệ sinh" : "Đèn hành lang trước căn hộ không sáng") : titles[random.nextInt(titles.length)];
            r.category = main ? (i == 0 ? "Nước" : "Điện") : categories[random.nextInt(categories.length)];
            r.priority = main ? "HIGH" : priorities[random.nextInt(priorities.length)];
            r.status = main ? (i == 0 ? "PROCESSING" : "NEW") : statuses[random.nextInt(statuses.length)];
            r.apartmentId = apartment.id;
            r.residentName = owner == null ? "Cư dân" : owner.fullName;
            r.createdBy = owner == null ? mainResident.id : owner.id;
            r.location = "Căn hộ " + apartment.code;
            r.description = switch (r.category) {
                case "Nước" -> "Nước rò rỉ tại khu vực nhà vệ sinh, cần kiểm tra và xử lý sớm.";
                case "Điện" -> "Thiết bị điện có dấu hiệu bất thường, đề nghị kỹ thuật kiểm tra.";
                case "Thang máy" -> "Thang máy hoạt động không ổn định trong giờ cao điểm.";
                case "Vệ sinh" -> "Khu vực hành lang chưa được vệ sinh đúng lịch.";
                case "An ninh" -> "Phát hiện người lạ tại khu vực hành lang, cần kiểm tra.";
                default -> "Đề nghị ban quản lý kiểm tra và hỗ trợ xử lý.";
            };
            r.createdAt = LocalDateTime.now().minusDays(random.nextInt(40)).minusHours(random.nextInt(12));
            r.dueDate = r.createdAt.plusDays(r.priority.equals("URGENT") ? 1 : 3);
            if (!r.status.equals("NEW")) {
                r.assignedTo = TECHNICIANS[random.nextInt(TECHNICIANS.length)];
            }
            if (r.status.equals("COMPLETED")) {
                r.completedAt = r.createdAt.plusHours(8 + random.nextInt(48));
                r.rating = 3 + random.nextInt(3);
                r.ratingComment = r.rating >= 4 ? "Đã xử lý nhanh, cảm ơn ban quản lý." : "Cần cải thiện thời gian phản hồi.";
            }
            requests.add(r);
        }
        requestRepository.saveAll(requests);

        List<RequestComment> comments = new ArrayList<>();
        for (MaintenanceRequest r : requests) {
            RequestComment c1 = new RequestComment();
            c1.requestId = r.id;
            c1.userName = r.residentName;
            c1.content = "Tôi đã gửi yêu cầu, mong ban quản lý kiểm tra giúp.";
            c1.internalNote = false;
            c1.createdAt = r.createdAt.plusMinutes(5);
            comments.add(c1);
            if (!r.status.equals("NEW")) {
                RequestComment c2 = new RequestComment();
                c2.requestId = r.id;
                c2.userName = r.assignedTo == null ? "Ban quản lý" : r.assignedTo;
                c2.content = "Đã tiếp nhận yêu cầu. Kỹ thuật sẽ kiểm tra trong thời gian sớm nhất.";
                c2.internalNote = false;
                c2.createdAt = r.createdAt.plusHours(1);
                comments.add(c2);
            }
            if (r.status.equals("COMPLETED")) {
                RequestComment c3 = new RequestComment();
                c3.requestId = r.id;
                c3.userName = r.assignedTo;
                c3.content = "Đã khắc phục xong sự cố và bàn giao lại cho cư dân.";
                c3.internalNote = false;
                c3.createdAt = r.completedAt;
                comments.add(c3);
            }
        }
        commentRepository.saveAll(comments);
    }

    private Apartment randomApartment() {
        List<Apartment> list = new ArrayList<>(apartmentByCode.values());
        for (int i = 0; i < 100; i++) {
            Apartment a = list.get(random.nextInt(list.size()));
            if ("OCCUPIED".equals(a.status)) return a;
        }
        return apartmentByCode.get("A-1205");
    }

    private void seedAnnouncements() {
        String[] titles = {
                "Bảo trì thang máy tòa B",
                "Lịch kiểm tra hệ thống PCCC toàn khu",
                "Nhắc thanh toán phí dịch vụ tháng 10",
                "Sự kiện cộng đồng Blue Moon tháng 11",
                "Tăng cường kiểm soát khách ra vào",
                "Bảo trì hệ thống cấp nước tòa A",
                "Hướng dẫn đăng ký phương tiện trực tuyến",
                "Kế hoạch phun thuốc diệt côn trùng"
        };
        String[] categories = {"MAINTENANCE", "SECURITY", "PAYMENT", "EVENT"};
        for (int i = 0; i < titles.length; i++) {
            Announcement a = new Announcement();
            a.title = titles[i];
            a.category = categories[i % categories.length];
            a.priority = i < 2 ? "HIGH" : i == 2 ? "URGENT" : "NORMAL";
            a.targetType = i == 0 || i == 5 ? "BUILDING" : "ALL";
            a.targetValue = i == 0 ? "B" : i == 5 ? "A" : null;
            a.status = i == 7 ? "DRAFT" : "PUBLISHED";
            a.content = switch (a.category) {
                case "MAINTENANCE" -> "Ban quản lý thông báo tạm ngừng cung cấp dịch vụ để phục vụ công tác bảo trì. Thời gian dự kiến từ 08:00 đến 11:00. Mong quý cư dân sắp xếp công việc phù hợp.";
                case "SECURITY" -> "Nhằm đảm bảo an ninh, ban quản lý đề nghị cư dân đăng ký khách trước khi đến và phối hợp với lễ tân khi khách vào khu vực căn hộ.";
                case "PAYMENT" -> "Đề nghị quý cư dân kiểm tra hóa đơn phí dịch vụ và thanh toán đúng hạn. Các hóa đơn quá hạn có thể phát sinh phí nhắc nợ theo quy định.";
                default -> "Blue Moon tổ chức chương trình gặp gỡ cộng đồng tại sảnh tòa A. Rất mong nhận được sự tham gia của quý cư dân.";
            };
            a.publishedAt = LocalDateTime.now().minusDays(i + 1).withHour(8).withMinute(30);
            a.createdBy = "Trần Thu Hà";
            a.totalRecipients = a.targetType.equals("ALL") ? 342 : 114;
            a.readCount = 60 + random.nextInt(200);
            a.createdAt = a.publishedAt.minusHours(2);
            announcementRepository.save(a);
            if (i < 3 && mainResident != null) {
                AnnouncementRead ar = new AnnouncementRead();
                ar.announcementId = a.id;
                ar.residentId = mainResident.id;
                ar.readAt = a.publishedAt.plusHours(1);
                announcementReadRepository.save(ar);
            }
        }
    }

    private void seedVisitors() {
        String[] names = {"Nguyễn Văn Khách", "Trần Thị Hồng", "Lê Quang Duy", "Phạm Thu Trang", "Hoàng Anh Tuấn",
                "Vũ Thị Nga", "Đặng Minh Khoa", "Bùi Thanh Hà", "Ngô Quốc Việt", "Dương Kim Oanh"};
        String[] statuses = {"REGISTERED", "CHECKED_IN", "CHECKED_OUT", "EXPIRED", "REGISTERED"};
        for (int i = 0; i < 12; i++) {
            Apartment apartment = i < 2 ? apartmentByCode.get("A-1205") : randomApartment();
            Resident owner = ownerByApartment.get(apartment.id);
            Visitor v = new Visitor();
            v.visitorName = i < 2 ? (i == 0 ? "Nguyễn Văn Nam" : "Trần Thị Hương") : names[i % names.length];
            v.apartmentId = apartment.id;
            v.registrantName = owner == null ? "Cư dân" : owner.fullName;
            v.expectedAt = LocalDateTime.now().plusDays(i - 4).withHour(9 + random.nextInt(9)).withMinute(0);
            v.status = i < 2 ? (i == 0 ? "REGISTERED" : "CHECKED_IN") : statuses[random.nextInt(statuses.length)];
            if (v.status.equals("CHECKED_IN") || v.status.equals("CHECKED_OUT")) {
                v.checkedInAt = v.expectedAt.plusMinutes(random.nextInt(20));
                v.confirmedBy = "Đỗ Quốc Bảo";
            }
            if (v.status.equals("CHECKED_OUT")) {
                v.checkedOutAt = v.checkedInAt.plusHours(1 + random.nextInt(3));
            }
            v.note = "Khách đến thăm căn hộ " + apartment.code;
            v.createdAt = v.expectedAt.minusHours(3);
            visitorRepository.save(v);
        }
    }

    private void seedFacilities() {
        String[][] types = {
                {"ELV", "Thang máy", "Sảnh tầng 1", "KONE"},
                {"PUM", "Máy bơm nước", "Tầng hầm B1", "Grundfos"},
                {"GEN", "Máy phát điện", "Tầng hầm B2", "Cummins"},
                {"FIRE", "Hệ thống PCCC", "Tầng hầm B1", "Hochiki"},
                {"CAM", "Hệ thống camera", "Hành lang tầng 1", "Hikvision"}
        };
        List<Facility> facilities = new ArrayList<>();
        for (String building : List.of("A", "B", "C")) {
            Building b = buildingRepository.findByCode(building).orElseThrow();
            for (String[] t : types) {
                Facility f = new Facility();
                f.code = t[0] + "-" + building + "-01";
                f.name = t[1] + " " + building;
                f.buildingId = b.id;
                f.location = t[2];
                f.installedAt = LocalDate.now().minusYears(3).minusDays(random.nextInt(300));
                f.lastCheckAt = LocalDate.now().minusDays(15 + random.nextInt(60));
                f.nextMaintenanceAt = LocalDate.now().plusDays(-8 + random.nextInt(40));
                f.status = random.nextInt(100) < 8 ? "MAINTENANCE" : "ACTIVE";
                f.manufacturer = t[3];
                facilities.add(f);
            }
        }
        facilityRepository.saveAll(facilities);
        int seq = 1;
        for (Facility f : facilities) {
            for (int i = 0; i < 2; i++) {
                MaintenanceSchedule s = new MaintenanceSchedule();
                s.facilityId = f.id;
                s.title = (i == 0 ? "Kiểm tra định kỳ " : "Bảo dưỡng chuyên sâu ") + f.name;
                boolean past = i == 0;
                s.scheduledAt = LocalDateTime.now().plusDays(past ? -5 - random.nextInt(20) : 2 + random.nextInt(25))
                        .withHour(8 + random.nextInt(8)).withMinute(0);
                s.assignedTo = TECHNICIANS[random.nextInt(TECHNICIANS.length)];
                s.priority = random.nextInt(100) < 15 ? "HIGH" : "NORMAL";
                if (past) {
                    s.status = "COMPLETED";
                    s.result = "Thiết bị hoạt động bình thường, đã vệ sinh và tra dầu theo định kỳ.";
                    s.cost = money(300000 + random.nextInt(2500000));
                    s.completedAt = s.scheduledAt.plusHours(2);
                    s.materials = "Dầu bôi trơn, gioăng cao su";
                } else {
                    s.status = "SCHEDULED";
                }
                scheduleRepository.save(s);
                seq++;
            }
        }
    }

    private void seedFeedbacks() {
        String[] services = {"Thang máy", "Vệ sinh", "An ninh", "Kỹ thuật", "Lễ tân"};
        for (int i = 0; i < 12; i++) {
            Apartment apartment = i == 0 ? apartmentByCode.get("A-1205") : randomApartment();
            Resident owner = ownerByApartment.get(apartment.id);
            Feedback f = new Feedback();
            f.residentId = owner == null ? mainResident.id : owner.id;
            f.residentName = i == 0 && mainResident != null ? mainResident.fullName : (owner == null ? "Cư dân" : owner.fullName);
            f.apartmentCode = apartment.code;
            f.service = services[i % services.length];
            f.rating = i % 7 == 0 ? 3 : 4 + random.nextInt(2);
            f.content = f.rating >= 4 ? "Dịch vụ được cung cấp nhanh chóng, nhân viên thân thiện." : "Cần cải thiện thời gian phản hồi và chất lượng dịch vụ.";
            if (i % 3 == 0) {
                f.reply = "Cảm ơn cư dân đã góp ý. Ban quản lý ghi nhận và sẽ cải thiện trong thời gian tới.";
                f.replyStatus = "REPLIED";
            }
            f.createdAt = LocalDateTime.now().minusDays(i + 1).withHour(10).withMinute(15);
            feedbackRepository.save(f);
        }
    }

    private void seedSettings() {
        setting("system.name", "Blue Moon", "Tên hệ thống hiển thị");
        setting("system.short_name", "BLUEMOON", "Tên viết tắt thương hiệu");
        setting("system.hotline", "1900 6868", "Hotline ban quản lý");
        setting("system.email", "support@bluemoon.vn", "Email hỗ trợ");
        setting("finance.due_days", "15", "Số ngày đến hạn thanh toán mặc định");
        setting("finance.late_alert_days", "30", "Số ngày quá hạn để cảnh báo");
        setting("finance.meter_warning_percent", "30", "Ngưỡng cảnh báo tiêu thụ bất thường (%)");
        setting("notification.email_enabled", "true", "Gửi thông báo qua email");
        setting("security.max_login_attempts", "5", "Số lần đăng nhập sai tối đa");
        setting("booking.enabled", "false", "Bật đặt tiện ích cộng đồng");
    }

    private void setting(String key, String value, String description) {
        Setting s = new Setting();
        s.settingKey = key;
        s.settingValue = value;
        s.description = description;
        settingRepository.save(s);
    }

    private void seedAuditLogs() {
        String[] actions = {
                "Đăng nhập hệ thống", "Tạo hóa đơn kỳ tháng 10/2026", "Ghi nhận thanh toán",
                "Cập nhật thông tin căn hộ", "Phân công yêu cầu sửa chữa", "Tạo thông báo mới",
                "Cập nhật đơn giá phí quản lý", "Khóa tài khoản người dùng", "Ghi chỉ số điện nước",
                "Phê duyệt điều chỉnh hóa đơn", "Thêm cư dân vào căn hộ", "Đăng ký khách ra vào"
        };
        String[] users = {"admin", "manager", "ketoan", "kythuat", "baove"};
        String[] entities = {"AUTH", "INVOICE", "PAYMENT", "APARTMENT", "REQUEST", "ANNOUNCEMENT", "FEE_TYPE", "USER", "METER", "INVOICE", "RESIDENT", "VISITOR"};
        List<AuditLog> logs = new ArrayList<>();
        for (int i = 0; i < 45; i++) {
            AuditLog log = new AuditLog();
            log.username = users[random.nextInt(users.length)];
            int idx = random.nextInt(actions.length);
            log.action = actions[idx];
            log.entityType = entities[idx];
            log.entityId = String.valueOf(100 + random.nextInt(900));
            log.result = "SUCCESS";
            log.details = "Thao tác được thực hiện trên môi trường demo Blue Moon";
            log.createdAt = LocalDateTime.now().minusHours(i * 5L + random.nextInt(4));
            logs.add(log);
        }
        auditLogRepository.saveAll(logs);
    }

    private String personName() {
        return LAST_NAMES[random.nextInt(LAST_NAMES.length)] + " "
                + MIDDLE_NAMES[random.nextInt(MIDDLE_NAMES.length)] + " "
                + GIVEN_NAMES[random.nextInt(GIVEN_NAMES.length)];
    }

    private String phone() {
        return "0" + (random.nextBoolean() ? "9" : "8") + String.format("%08d", random.nextInt(100_000_000));
    }

    private BigDecimal money(double value) {
        return BigDecimal.valueOf(Math.round(value)).setScale(2, RoundingMode.HALF_UP);
    }
}
