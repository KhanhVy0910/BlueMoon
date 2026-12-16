package com.bluemoon.seed;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import com.bluemoon.service.InvoiceService;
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
    private static final String[] LAST_NAMES = {"Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Vũ", "Đặng", "Bùi", "Đỗ", "Ngô", "Dương", "Lý", "Phan", "Trịnh"};
    private static final String[] MIDDLE_NAMES = {"Văn", "Thị", "Minh", "Quốc", "Thu", "Ngọc", "Hoàng", "Đức", "Thanh", "Gia", "Khánh", "Bảo", "Anh", "Hữu"};
    private static final String[] GIVEN_NAMES = {"An", "Bình", "Châu", "Dũng", "Hà", "Hải", "Hiếu", "Hoa", "Hùng", "Lan", "Linh", "Long", "Mai", "Nam", "Nga", "Nhung", "Phong", "Phương", "Quân", "Sơn", "Tâm", "Thảo", "Thắng", "Trang", "Trung", "Tuấn", "Vy", "Yến", "Khoa", "Ngân", "Thư", "Uyên"};
    private static final String[] CITIES = {
            "Số 12 Nguyễn Trãi, Thanh Xuân, Hà Nội",
            "Số 88 Lê Lợi, Hải Châu, Đà Nẵng",
            "Số 25 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh",
            "Khu đô thị Mỹ Đình, Nam Từ Liêm, Hà Nội",
            "Số 15 Trần Phú, Nha Trang, Khánh Hòa",
            "Số 42 Hùng Vương, Hồng Bàng, Hải Phòng",
            "Số 10 Phan Chu Trinh, Hoàn Kiếm, Hà Nội",
            "Số 76 Bạch Đằng, Hàng Kênh, Hải Phòng"
    };

    @Value("${bluemoon.seed.enabled:true}")
    private boolean seedEnabled;

    @Autowired private RoleRepository roleRepository;
    @Autowired private UserAccountRepository userRepository;
    @Autowired private BuildingRepository buildingRepository;
    @Autowired private FloorRepository floorRepository;
    @Autowired private ApartmentRepository apartmentRepository;
    @Autowired private ApartmentStatusHistoryRepository historyRepository;
    @Autowired private HouseholdRepository householdRepository;
    @Autowired private ResidentRepository residentRepository;
    @Autowired private ResidentApartmentRelationRepository relationRepository;
    @Autowired private ResidentChangeRepository changeRepository;
    @Autowired private ResidenceRegistrationRepository registrationRepository;
    @Autowired private FeeTypeRepository feeTypeRepository;
    @Autowired private BillingPeriodRepository periodRepository;
    @Autowired private MeterRepository meterRepository;
    @Autowired private MeterReadingRepository readingRepository;
    @Autowired private VehicleRepository vehicleRepository;
    @Autowired private VehicleRegistrationRepository vehicleRegistrationRepository;
    @Autowired private AccessCardRepository cardRepository;
    @Autowired private CardAssignmentRepository assignmentRepository;
    @Autowired private CardRequestRepository cardRequestRepository;
    @Autowired private AnnouncementRepository announcementRepository;
    @Autowired private AnnouncementRecipientRepository recipientRepository;
    @Autowired private MaintenanceRequestRepository maintenanceRepository;
    @Autowired private UserNotificationRepository notificationRepository;
    @Autowired private AuditLogRepository auditLogRepository;
    @Autowired private InvoiceService invoiceService;
    @Autowired private PasswordEncoder passwordEncoder;

    @Autowired private InvoiceRepository invoiceRepository;
    @Autowired private PaymentRepository paymentRepository;
    @Autowired private PaymentAllocationRepository allocationRepository;

    private final Random random = new Random(20261216);
    private final Map<String, UserAccount> accounts = new HashMap<>();
    private final Map<String, Resident> residentByApartmentCode = new HashMap<>();
    private final Map<Long, Resident> headResidentByApartment = new HashMap<>();
    private final Map<Long, Household> householdByApartment = new HashMap<>();
    private final List<Apartment> occupiedApartments = new ArrayList<>();
    private final List<Resident> allResidents = new ArrayList<>();
    private final List<ResidentApartmentRelation> familyRelations = new ArrayList<>();
    private final List<VehicleRegistration> allRegistrations = new ArrayList<>();
    private final List<VehicleRegistration> activeRegistrations = new ArrayList<>();
    private final Map<Long, CardAssignment> activeVehicleCardByRegistration = new HashMap<>();
    private UserAccount adminUser;
    private UserAccount accountantUser;
    private int paymentSeq = 1;

    @Override
    public void run(String... args) {
        if (!seedEnabled) return;
        if (buildingRepository.count() > 0) return;

        seedUsers();
        seedBuildingsAndApartments();
        seedFeeTypes();
        List<BillingPeriod> periods = seedPeriods();
        seedHouseholdsAndResidents();
        seedMetersAndReadings(periods);
        seedVehicles();
        seedInvoicesAndPayments(periods);
        seedAccessCards();
        seedMaintenance();
        seedAnnouncements();
        seedRegistrationsAndChanges();
        seedNotifications();
        seedAuditLogs();
    }

    private Role role(String code) {
        return roleRepository.findByCode(code).orElseThrow();
    }

    private void seedUsers() {
        String password = passwordEncoder.encode("123456");
        adminUser = account("admin", "admin@bluemoon.vn", "Nguyễn Hoàng Minh", "0911000001", role("ADMIN"), password);
        accountantUser = account("ketoan", "ketoan@bluemoon.vn", "Lê Thị Mai", "0911000003", role("ACCOUNTANT"), password);
        account("resident", "resident@bluemoon.vn", "Nguyễn Minh Anh", "0901234567", role("RESIDENT"), password);
        account("resident2", "resident2@bluemoon.vn", "Trần Thu Hà", "0901234568", role("RESIDENT"), password);
        account("resident3", "resident3@bluemoon.vn", "Lê Quốc Bảo", "0901234569", role("RESIDENT"), password);

        UserAccount pending = account("pendingresident", "pending@bluemoon.vn", "Phạm Gia Hân", "0901234570", role("RESIDENT"), password);
        pending.approvalStatus = "PENDING";
        pending.requestedApartmentCode = "D-0502";
        pending.requestedIdNumber = "001203012345";
        pending.hasCompletedOnboarding = false;
        userRepository.save(pending);
    }

    private UserAccount account(String username, String email, String fullName, String phone, Role role, String password) {
        UserAccount u = new UserAccount();
        u.username = username;
        u.email = email;
        u.fullName = fullName;
        u.phone = phone;
        u.roleId = role.id;
        u.passwordHash = password;
        u.lastLoginAt = LocalDateTime.now().minusHours(1);
        u.hasCompletedOnboarding = true;
        UserAccount saved = userRepository.save(u);
        accounts.put(username, saved);
        return saved;
    }

    private void seedBuildingsAndApartments() {
        String[][] data = {
                {"A", "Blue Moon Alpha", "12"},
                {"B", "Blue Moon Beta", "12"},
                {"C", "Blue Moon Gamma", "10"},
                {"D", "Blue Moon Delta", "11"}
        };
        Set<String> mustBeOccupied = Set.of("A-1205", "B-0803", "C-0606", "D-0502");
        for (String[] b : data) {
            Building building = new Building();
            building.code = b[0];
            building.name = b[1];
            building.note = "Chung cư Blue Moon - tòa " + b[0];
            building.status = "ACTIVE";
            buildingRepository.save(building);
            int floors = Integer.parseInt(b[2]);
            for (int floorNo = 1; floorNo <= floors; floorNo++) {
                Floor floor = new Floor();
                floor.buildingId = building.id;
                floor.floorNumber = floorNo;
                floor.status = "ACTIVE";
                floorRepository.save(floor);
                for (int unit = 1; unit <= 8; unit++) {
                    Apartment apartment = new Apartment();
                    apartment.apartmentCode = b[0] + "-" + floorNo + String.format("%02d", unit);
                    apartment.floorId = floor.id;
                    apartment.apartmentType = unit <= 2 ? "Studio" : unit <= 5 ? "2 phòng ngủ" : unit <= 7 ? "3 phòng ngủ" : "Penthouse";
                    int baseArea = unit <= 2 ? 43 : unit <= 5 ? 66 : unit <= 7 ? 90 : 132;
                    apartment.area = BigDecimal.valueOf(baseArea + floorNo + random.nextInt(9));
                    if (mustBeOccupied.contains(apartment.apartmentCode)) {
                        apartment.status = "OCCUPIED";
                    } else {
                        int roll = random.nextInt(100);
                        apartment.status = roll < 79 ? "OCCUPIED" : roll < 92 ? "VACANT" : roll < 97 ? "MAINTENANCE" : "INACTIVE";
                    }
                    apartment.note = "OCCUPIED".equals(apartment.status) ? null
                            : "VACANT".equals(apartment.status) ? "Căn hộ đang chờ khách thuê"
                            : "MAINTENANCE".equals(apartment.status) ? "Đang bảo trì hệ thống điện nước" : "Tạm ngưng sử dụng";
                    apartmentRepository.save(apartment);
                    if ("OCCUPIED".equals(apartment.status)) {
                        occupiedApartments.add(apartment);
                    }
                    ApartmentStatusHistory history = new ApartmentStatusHistory();
                    history.apartmentId = apartment.id;
                    history.oldStatus = "OCCUPIED".equals(apartment.status) ? "VACANT" : "OCCUPIED";
                    history.newStatus = apartment.status;
                    history.reason = "Cập nhật trạng thái căn hộ " + apartment.apartmentCode;
                    history.changedBy = adminUser.id;
                    history.changedAt = LocalDateTime.now().minusDays(random.nextInt(180)).withHour(9).withMinute(0);
                    historyRepository.save(history);
                }
            }
        }
    }

    private void seedFeeTypes() {
        fee("FEE-MGMT", "Phí quản lý", "MANDATORY", "PER_AREA", "APARTMENT", null, null, "m²", 8000);
        fee("FEE-ELECTRIC", "Tiền điện", "MANDATORY", "PER_USAGE", "METER", "ELECTRICITY", null, "kWh", 3500);
        fee("FEE-WATER", "Tiền nước", "MANDATORY", "PER_USAGE", "METER", "WATER", null, "m³", 12000);
        fee("FEE-MOTO", "Phí gửi xe máy", "MANDATORY", "PER_QUANTITY", "VEHICLE", null, "MOTORBIKE", "xe/tháng", 120000);
        fee("FEE-CAR", "Phí gửi ô tô", "MANDATORY", "PER_QUANTITY", "VEHICLE", null, "CAR", "xe/tháng", 1200000);
        fee("FEE-EMOTO", "Phí gửi xe máy điện", "MANDATORY", "PER_QUANTITY", "VEHICLE", null, "ELECTRIC_MOTORBIKE", "xe/tháng", 100000);
        fee("FEE-EBIKE", "Phí gửi xe đạp điện", "MANDATORY", "PER_QUANTITY", "VEHICLE", null, "ELECTRIC_BICYCLE", "xe/tháng", 60000);
        fee("FEE-SERVICE", "Phí dịch vụ chung", "MANDATORY", "FIXED", "APARTMENT", null, null, "tháng", 150000);
        FeeType charity = new FeeType();
        charity.code = "FEE-CHARITY";
        charity.name = "Quỹ từ thiện";
        charity.category = "VOLUNTARY";
        charity.calculationMethod = "FREE_AMOUNT";
        charity.dataSource = "MANUAL";
        charity.unit = "đồng";
        charity.description = "Khoản đóng góp tự nguyện";
        feeTypeRepository.save(charity);
    }

    private void fee(String code, String name, String category, String method, String source,
                     String meterType, String vehicleType, String unit, double price) {
        FeeType f = new FeeType();
        f.code = code;
        f.name = name;
        f.category = category;
        f.calculationMethod = method;
        f.dataSource = source;
        f.meterType = meterType;
        f.vehicleType = vehicleType;
        f.unit = unit;
        f.defaultUnitPrice = money(price);
        feeTypeRepository.save(f);
    }

    private List<BillingPeriod> seedPeriods() {
        List<BillingPeriod> periods = new ArrayList<>();
        YearMonth start = YearMonth.of(2026, 3);
        for (int i = 0; i < 10; i++) {
            YearMonth ym = start.plusMonths(i);
            BillingPeriod p = new BillingPeriod();
            p.code = ym.format(DateTimeFormatter.ofPattern("yyyyMM"));
            p.name = "Tháng " + ym.format(DateTimeFormatter.ofPattern("MM/yyyy"));
            p.startDate = ym.atDay(1);
            p.endDate = ym.atEndOfMonth();
            p.dueDate = ym.atEndOfMonth().plusDays(15);
            p.status = i == 9 ? "DRAFT" : i == 8 ? "OPEN" : "CLOSED";
            p.note = "Kỳ thanh toán " + p.name;
            periods.add(periodRepository.save(p));
        }
        return periods;
    }

    private void seedHouseholdsAndResidents() {
        Map<String, String> targetNames = new LinkedHashMap<>();
        targetNames.put("A-1205", "Nguyễn Minh Anh");
        targetNames.put("B-0803", "Trần Thu Hà");
        targetNames.put("C-0606", "Lê Quốc Bảo");
        Map<String, String> targetAccounts = Map.of(
                "A-1205", "resident",
                "B-0803", "resident2",
                "C-0606", "resident3"
        );

        int residentSeq = 1;
        for (Apartment apartment : occupiedApartments) {
            Household household = new Household();
            household.householdCode = "H-" + apartment.apartmentCode;
            household.apartmentId = apartment.id;
            household.status = "ACTIVE";
            householdRepository.save(household);
            householdByApartment.put(apartment.id, household);

            boolean isOwner = targetNames.containsKey(apartment.apartmentCode)
                    ? !"C-0606".equals(apartment.apartmentCode)
                    : random.nextInt(100) < 68;
            String headName = targetNames.getOrDefault(apartment.apartmentCode, personName());
            LocalDate start = LocalDate.now().minusMonths(6 + random.nextInt(42));
            Resident head = resident(residentSeq++, headName, randomPhone(residentSeq), "resident" + residentSeq + "@bluemoon.vn",
                    household.id, "HEAD", isOwner ? "OWNER" : "TENANT", start, true, false);
            headResidentByApartment.put(apartment.id, head);
            if (targetNames.containsKey(apartment.apartmentCode)) {
                residentByApartmentCode.put(apartment.apartmentCode, head);
            }
            addRelation(head.id, apartment.id, isOwner ? "OWNER" : "TENANT", start, null, "ACTIVE");

            int familyCount = targetNames.containsKey(apartment.apartmentCode) ? 2 : random.nextInt(100) < 32 ? 0 : random.nextInt(100) < 68 ? 1 : random.nextInt(100) < 78 ? 2 : 3;
            for (int m = 0; m < familyCount; m++) {
                String relationship = m == 0 && random.nextInt(100) < 65 ? "SPOUSE"
                        : m > 0 && random.nextInt(100) < 60 ? "CHILD"
                        : new String[]{"CHILD", "PARENT", "SIBLING", "OTHER"}[random.nextInt(4)];
                boolean temporary = random.nextInt(100) < 18;
                LocalDate memberStart = LocalDate.now().minusMonths(2 + random.nextInt(38));
                Resident member = resident(residentSeq++, personName(), randomPhone(residentSeq),
                        "member" + residentSeq + "@bluemoon.vn", household.id, relationship, "FAMILY_MEMBER",
                        memberStart, false, temporary);
                addRelation(member.id, apartment.id, "FAMILY_MEMBER", memberStart, null, "ACTIVE");
            }
        }

        linkResidentAccount("A-1205", "resident");
        linkResidentAccount("B-0803", "resident2");
        linkResidentAccount("C-0606", "resident3");
    }

    private void linkResidentAccount(String apartmentCode, String username) {
        Resident resident = residentByApartmentCode.get(apartmentCode);
        UserAccount account = accounts.get(username);
        if (resident != null && account != null) {
            resident.userId = account.id;
            residentRepository.save(resident);
        }
    }

    private Resident resident(int seq, String name, String phone, String email, Long householdId,
                              String relationship, String relationType, LocalDate start, boolean head, boolean temporary) {
        Resident r = new Resident();
        r.residentCode = "R-" + String.format("%05d", seq);
        r.householdId = householdId;
        r.fullName = name;
        r.gender = random.nextBoolean() ? "MALE" : "FEMALE";
        r.dob = LocalDate.now().minusYears(head ? 25 + random.nextInt(40) : 5 + random.nextInt(60))
                .minusDays(random.nextInt(365));
        r.idNumber = String.format("0012%08d", 10000000 + seq * 137 + random.nextInt(50));
        r.phone = phone;
        r.email = email;
        r.relationshipToHead = relationship;
        r.residenceType = temporary ? "TEMPORARY" : "PERMANENT";
        r.status = "ACTIVE";
        r.createdAt = start.atStartOfDay();
        Resident saved = residentRepository.save(r);
        allResidents.add(saved);
        return saved;
    }

    private ResidentApartmentRelation addRelation(Long residentId, Long apartmentId, String type,
                                                   LocalDate start, LocalDate end, String status) {
        ResidentApartmentRelation rel = new ResidentApartmentRelation();
        rel.residentId = residentId;
        rel.apartmentId = apartmentId;
        rel.relationshipType = type;
        rel.startDate = start;
        rel.endDate = end;
        rel.status = status;
        ResidentApartmentRelation saved = relationRepository.save(rel);
        if ("FAMILY_MEMBER".equals(type)) {
            familyRelations.add(saved);
        }
        return saved;
    }

    private String randomPhone(int seq) {
        return "09" + String.format("%08d", 10000000 + (seq * 7919) % 89999999);
    }

    private void seedMetersAndReadings(List<BillingPeriod> periods) {
        int meterSeq = 1;
        int openIndex = periods.size() - 2;
        for (Apartment apartment : occupiedApartments) {
            double electricInitial = 1200 + random.nextInt(4200);
            double waterInitial = 80 + random.nextInt(520);
            Meter electric = meter(meterSeq++, apartment.id, "ELECTRICITY", electricInitial);
            Meter water = meter(meterSeq++, apartment.id, "WATER", waterInitial);
            double e = electricInitial;
            double w = waterInitial;
            for (int i = 0; i < periods.size() - 1; i++) {
                BillingPeriod period = periods.get(i);
                double eUsage = 65 + random.nextInt(280) + ("OPEN".equals(period.status) ? random.nextInt(30) : 0);
                double wUsage = 4 + random.nextInt(34);
                String status = "VERIFIED";
                if (i == openIndex) {
                    int roll = random.nextInt(100);
                    if (roll < 12) status = "PENDING";
                    else if (roll < 16) status = "REJECTED";
                }
                reading(electric, period, e, e + eUsage, status);
                reading(water, period, w, w + wUsage, status);
                e += eUsage;
                w += wUsage;
            }
        }
    }

    private Meter meter(int seq, Long apartmentId, String type, double initial) {
        Meter m = new Meter();
        m.meterCode = (type.startsWith("E") ? "E-" : "W-") + String.format("%05d", seq);
        m.apartmentId = apartmentId;
        m.meterType = type;
        m.initialReading = BigDecimal.valueOf(initial).setScale(2, RoundingMode.HALF_UP);
        m.installedDate = LocalDate.now().minusYears(2);
        m.status = "ACTIVE";
        return meterRepository.save(m);
    }

    private void reading(Meter meter, BillingPeriod period, double start, double end, String status) {
        MeterReading r = new MeterReading();
        r.meterId = meter.id;
        r.billingPeriodId = period.id;
        r.startReading = BigDecimal.valueOf(start).setScale(2, RoundingMode.HALF_UP);
        r.endReading = BigDecimal.valueOf(end).setScale(2, RoundingMode.HALF_UP);
        r.consumption = r.endReading.subtract(r.startReading).setScale(2, RoundingMode.HALF_UP);
        r.readingDate = period.startDate.plusDays(2 + random.nextInt(6));
        r.status = status;
        r.recordedBy = adminUser.id;
        if ("VERIFIED".equals(status)) {
            r.verifiedBy = adminUser.id;
            r.verifiedAt = r.readingDate.atTime(9, 0);
        } else if ("REJECTED".equals(status)) {
            r.verifiedBy = adminUser.id;
            r.verifiedAt = r.readingDate.atTime(10, 30);
            r.rejectionReason = "Chỉ số không khớp với ảnh chụp công tơ";
        }
        readingRepository.save(r);
    }

    private void seedVehicles() {
        int seq = 1;
        String[] brands = {"Honda", "Yamaha", "Suzuki", "Toyota", "Mazda", "Kia", "VinFast", "Ford"};
        String[] colors = {"Đen", "Trắng", "Xám", "Đỏ", "Xanh dương", "Bạc"};
        for (Apartment apartment : occupiedApartments) {
            Resident head = headResidentByApartment.get(apartment.id);
            if (head == null) continue;
            int roll = random.nextInt(100);
            if (roll < 52) {
                registration(vehicle(seq++, "MOTORBIKE", "29B-", brands[random.nextInt(4)], colors[random.nextInt(colors.length)]), head, apartment);
            }
            if (roll >= 48 && roll < 68) {
                registration(vehicle(seq++, "CAR", "30A-", brands[3 + random.nextInt(5)], colors[random.nextInt(colors.length)]), head, apartment);
            }
            if (roll >= 65 && roll < 77) {
                registration(vehicle(seq++, "ELECTRIC_MOTORBIKE", "29E-", "VinFast", colors[random.nextInt(colors.length)]), head, apartment);
            }
            if (roll >= 74 && roll < 83) {
                registration(vehicle(seq++, "ELECTRIC_BICYCLE", "29EB-", "VinFast", colors[random.nextInt(colors.length)]), head, apartment);
            }
        }
    }

    private Vehicle vehicle(int seq, String type, String prefix, String brand, String color) {
        Vehicle v = new Vehicle();
        v.licensePlate = prefix + String.format("%05d", seq);
        v.vehicleType = type;
        v.brand = brand;
        v.color = color;
        return vehicleRepository.save(v);
    }

    private void registration(Vehicle vehicle, Resident resident, Apartment apartment) {
        int roll = random.nextInt(100);
        LocalDate start = LocalDate.now().minusMonths(2 + random.nextInt(24));
        VehicleRegistration r = new VehicleRegistration();
        r.vehicleId = vehicle.id;
        r.residentId = resident.id;
        r.apartmentId = apartment.id;
        r.startDate = start;
        r.createdBy = adminUser.id;
        if (roll < 83) {
            r.status = "ACTIVE";
            r.approvedBy = adminUser.id;
            r.approvedAt = start.plusDays(1).atTime(9, 0);
            r.note = "Đăng ký phương tiện đã được duyệt";
        } else if (roll < 90) {
            r.status = "PENDING";
            r.note = "Đang chờ ban quản lý xác minh giấy tờ xe";
        } else if (roll < 96) {
            r.status = "ENDED";
            r.endDate = start.plusMonths(1 + random.nextInt(8));
            if (r.endDate.isAfter(LocalDate.now())) r.endDate = LocalDate.now().minusDays(1);
            r.approvedBy = adminUser.id;
            r.approvedAt = start.plusDays(1).atTime(9, 0);
            r.note = "Đã kết thúc đăng ký phương tiện";
        } else {
            r.status = "REJECTED";
            r.endDate = start.plusDays(5);
            r.approvedBy = adminUser.id;
            r.approvedAt = start.plusDays(2).atTime(11, 0);
            r.rejectionReason = "Biển số xe không khớp với đăng ký";
            r.note = "Từ chối duyệt đăng ký phương tiện";
        }
        VehicleRegistration saved = vehicleRegistrationRepository.save(r);
        allRegistrations.add(saved);
        if ("ACTIVE".equals(saved.status)) {
            activeRegistrations.add(saved);
        }
    }

    private void seedInvoicesAndPayments(List<BillingPeriod> periods) {
        int openIndex = periods.size() - 2;
        String[] cancelReasons = {
                "Căn hộ chuyển sang trạng thái bảo trì trong kỳ",
                "Điều chỉnh lại chỉ số đồng hồ do nhập sai",
                "Phát hành trùng kỳ thanh toán",
                "Chủ hộ yêu cầu hủy hóa đơn để phát hành lại"
        };
        for (int pIdx = 0; pIdx < periods.size() - 1; pIdx++) {
            BillingPeriod period = periods.get(pIdx);
            boolean open = pIdx == openIndex;
            invoiceService.generate(period, occupiedApartments, adminUser.id);
            List<Invoice> invoices = invoiceRepository.findByBillingPeriodId(period.id);
            for (Invoice invoice : invoices) {
                int roll = random.nextInt(100);
                String target;
                if (open) {
                    if (roll < 20) target = "DRAFT";
                    else if (roll < 56) target = "ISSUED";
                    else if (roll < 72) target = "PARTIALLY_PAID";
                    else target = "PAID";
                } else if (pIdx <= 4) {
                    if (roll < 76) target = "PAID";
                    else if (roll < 86) target = "PARTIALLY_PAID";
                    else if (roll < 94) target = "ISSUED";
                    else target = "CANCELLED";
                } else {
                    if (roll < 64) target = "PAID";
                    else if (roll < 79) target = "PARTIALLY_PAID";
                    else if (roll < 90) target = "ISSUED";
                    else target = "CANCELLED";
                }

                invoice.status = target;
                invoice.dueDate = period.dueDate;
                invoice.issuedBy = null;
                invoice.issuedAt = null;
                invoice.cancelledBy = null;
                invoice.cancelledAt = null;
                invoice.cancelReason = null;
                if ("CANCELLED".equals(target)) {
                    invoice.cancelledBy = adminUser.id;
                    invoice.cancelledAt = period.startDate.plusDays(8).atTime(15, 0);
                    invoice.cancelReason = cancelReasons[random.nextInt(cancelReasons.length)];
                } else if (!"DRAFT".equals(target)) {
                    LocalDateTime issuedAt = period.startDate.plusDays(5).atTime(10, 0);
                    if (issuedAt.isAfter(LocalDateTime.now())) issuedAt = LocalDateTime.now().minusHours(3);
                    invoice.issuedBy = adminUser.id;
                    invoice.issuedAt = issuedAt;
                }
                invoiceRepository.save(invoice);
            }

            for (Invoice invoice : invoices) {
                if ("PAID".equals(invoice.status)) {
                    BigDecimal amount = invoice.totalAmount;
                    Payment payment = createPayment(amount, randomPaymentMethod(), "CONFIRMED",
                            invoice.issuedAt.plusDays(1 + random.nextInt(14)).plusHours(random.nextInt(6)),
                            "Thanh toán đầy đủ hóa đơn " + invoice.invoiceNumber);
                    allocate(payment, invoice, amount);
                } else if ("PARTIALLY_PAID".equals(invoice.status)) {
                    BigDecimal total = invoice.totalAmount;
                    if (random.nextBoolean()) {
                        BigDecimal first = total.multiply(BigDecimal.valueOf(0.25 + random.nextDouble() * 0.3)).setScale(2, RoundingMode.HALF_UP);
                        Payment payment = createPayment(first, randomPaymentMethod(), "CONFIRMED",
                                invoice.issuedAt.plusDays(2 + random.nextInt(8)),
                                "Thanh toán một phần hóa đơn " + invoice.invoiceNumber);
                        allocate(payment, invoice, first);
                    } else {
                        BigDecimal first = total.multiply(BigDecimal.valueOf(0.2 + random.nextDouble() * 0.18)).setScale(2, RoundingMode.HALF_UP);
                        BigDecimal second = total.multiply(BigDecimal.valueOf(0.15 + random.nextDouble() * 0.18)).setScale(2, RoundingMode.HALF_UP);
                        LocalDateTime issuedAt = invoice.issuedAt;
                        Payment p1 = createPayment(first, "BANK_TRANSFER", "CONFIRMED", issuedAt.plusDays(2).plusHours(2),
                                "Thanh toán đợt 1 hóa đơn " + invoice.invoiceNumber);
                        allocate(p1, invoice, first);
                        Payment p2 = createPayment(second, "CASH", "CONFIRMED", issuedAt.plusDays(9).plusHours(4),
                                "Thanh toán đợt 2 hóa đơn " + invoice.invoiceNumber);
                        allocate(p2, invoice, second);
                    }
                } else if ("ISSUED".equals(invoice.status) && random.nextInt(100) < 12) {
                    BigDecimal amount = invoice.totalAmount.multiply(BigDecimal.valueOf(0.4 + random.nextDouble() * 0.3)).setScale(2, RoundingMode.HALF_UP);
                    String status = random.nextInt(100) < 65 ? "PENDING" : "FAILED";
                    Payment payment = createUnconfirmedPayment(amount, "BANK_TRANSFER", status,
                            LocalDateTime.now().minusDays(random.nextInt(8)).minusHours(random.nextInt(12)),
                            "Thanh toán chờ xác nhận hóa đơn " + invoice.invoiceNumber);
                    allocate(payment, invoice, amount);
                }
            }
        }
    }

    private String randomPaymentMethod() {
        return random.nextInt(100) < 58 ? "BANK_TRANSFER" : "CASH";
    }

    private Payment createPayment(BigDecimal amount, String method, String status, LocalDateTime paidAt, String note) {
        Payment p = new Payment();
        p.paymentNumber = "PAY-2026-" + String.format("%05d", paymentSeq++);
        p.paymentMethod = method;
        p.amount = amount;
        p.status = status;
        p.transactionRef = "BANK_TRANSFER".equals(method) ? "FT2026" + String.format("%07d", paymentSeq) : null;
        p.paidAt = paidAt;
        p.createdBy = accountantUser.id;
        p.confirmedBy = accountantUser.id;
        p.confirmedAt = paidAt;
        p.note = note;
        p.createdAt = paidAt.minusHours(1);
        p.updatedAt = paidAt;
        return paymentRepository.save(p);
    }

    private Payment createUnconfirmedPayment(BigDecimal amount, String method, String status, LocalDateTime createdAt, String note) {
        Payment p = new Payment();
        p.paymentNumber = "PAY-2026-" + String.format("%05d", paymentSeq++);
        p.paymentMethod = method;
        p.amount = amount;
        p.status = status;
        p.transactionRef = "BANK_TRANSFER".equals(method) ? "FT2026" + String.format("%07d", paymentSeq) : null;
        p.paidAt = createdAt;
        p.createdBy = accountantUser.id;
        p.confirmedBy = null;
        p.confirmedAt = null;
        p.note = note;
        p.createdAt = createdAt;
        p.updatedAt = createdAt;
        return paymentRepository.save(p);
    }

    private void allocate(Payment payment, Invoice invoice, BigDecimal amount) {
        PaymentAllocation allocation = new PaymentAllocation();
        allocation.id = new PaymentAllocation.PaymentAllocationId(payment.id, invoice.id);
        allocation.amount = amount;
        allocation.createdAt = payment.createdAt;
        allocationRepository.save(allocation);
    }

    private void seedAccessCards() {
        List<AccessCard> elevatorCards = new ArrayList<>();
        List<AccessCard> vehicleCards = new ArrayList<>();
        int seq = 1;
        for (int i = 0; i < 150; i++) {
            AccessCard card = new AccessCard();
            card.cardCode = "CARD-E-" + String.format("%04d", seq++);
            card.cardType = "ELEVATOR";
            card.status = "AVAILABLE";
            card.note = "Thẻ thang máy";
            elevatorCards.add(cardRepository.save(card));
        }
        for (int i = 0; i < 130; i++) {
            AccessCard card = new AccessCard();
            card.cardCode = "CARD-V-" + String.format("%04d", seq++);
            card.cardType = "VEHICLE";
            card.status = "AVAILABLE";
            card.note = "Thẻ xe";
            vehicleCards.add(cardRepository.save(card));
        }

        int elevatorIdx = 0;
        for (Apartment apartment : occupiedApartments) {
            Resident head = headResidentByApartment.get(apartment.id);
            if (head == null || random.nextInt(100) >= 58) continue;
            if (elevatorIdx >= elevatorCards.size()) break;
            AccessCard card = elevatorCards.get(elevatorIdx++);
            CardAssignment assignment = new CardAssignment();
            assignment.cardId = card.id;
            assignment.residentId = head.id;
            assignment.apartmentId = apartment.id;
            assignment.usageType = "ELEVATOR";
            assignment.vehicleRegistrationId = null;
            assignment.issuedAt = LocalDateTime.now().minusMonths(1 + random.nextInt(18)).withHour(9).withMinute(0);
            assignment.issuedBy = adminUser.id;
            assignment.note = "Thẻ thang máy cho căn hộ " + apartment.apartmentCode;
            int fulfillment = random.nextInt(100);
            if (fulfillment < 76) {
                assignment.fulfillmentStatus = "ACTIVE";
                assignment.physicalConfirmedBy = adminUser.id;
                assignment.physicalConfirmedAt = assignment.issuedAt.plusDays(1);
                assignment.deliveredBy = adminUser.id;
                assignment.deliveredAt = assignment.issuedAt.plusDays(2);
            } else if (fulfillment < 90) {
                assignment.fulfillmentStatus = "READY_FOR_PICKUP";
                assignment.deliveredBy = adminUser.id;
                assignment.deliveredAt = assignment.issuedAt.plusDays(1);
            } else {
                assignment.fulfillmentStatus = "PENDING_PHYSICAL";
            }
            assignmentRepository.save(assignment);
            card.status = "ACTIVE";
            cardRepository.save(card);
        }

        int vehicleIdx = 0;
        for (VehicleRegistration registration : activeRegistrations) {
            if (random.nextInt(100) >= 65) continue;
            if (vehicleIdx >= vehicleCards.size()) break;
            AccessCard card = vehicleCards.get(vehicleIdx++);
            CardAssignment assignment = new CardAssignment();
            assignment.cardId = card.id;
            assignment.residentId = registration.residentId;
            assignment.apartmentId = registration.apartmentId;
            assignment.usageType = random.nextInt(100) < 70 ? "PARKING" : "MULTI_PURPOSE";
            assignment.vehicleRegistrationId = registration.id;
            assignment.issuedAt = LocalDateTime.now().minusMonths(1 + random.nextInt(15)).withHour(10).withMinute(0);
            assignment.issuedBy = adminUser.id;
            assignment.note = "Thẻ xe gắn với đăng ký phương tiện #" + registration.id;
            int fulfillment = random.nextInt(100);
            if (fulfillment < 72) {
                assignment.fulfillmentStatus = "ACTIVE";
                assignment.physicalConfirmedBy = adminUser.id;
                assignment.physicalConfirmedAt = assignment.issuedAt.plusDays(1);
                assignment.deliveredBy = adminUser.id;
                assignment.deliveredAt = assignment.issuedAt.plusDays(2);
            } else if (fulfillment < 88) {
                assignment.fulfillmentStatus = "READY_FOR_PICKUP";
                assignment.deliveredBy = adminUser.id;
                assignment.deliveredAt = assignment.issuedAt.plusDays(1);
            } else {
                assignment.fulfillmentStatus = "PENDING_PHYSICAL";
            }
            CardAssignment saved = assignmentRepository.save(assignment);
            activeVehicleCardByRegistration.put(registration.id, saved);
            card.status = "ACTIVE";
            cardRepository.save(card);
        }

        int blocked = 0, lost = 0, retired = 0;
        for (AccessCard card : cardRepository.findAllByOrderByCardCodeAsc()) {
            if (!"AVAILABLE".equals(card.status)) continue;
            int roll = random.nextInt(100);
            if (roll < 3 && blocked < 10) {
                card.status = "BLOCKED";
                card.note = "Tạm khóa thẻ theo yêu cầu cư dân";
                cardRepository.save(card);
                blocked++;
            } else if (roll >= 3 && roll < 6 && lost < 8) {
                card.status = "LOST";
                card.note = "Cư dân báo mất thẻ";
                cardRepository.save(card);
                lost++;
            } else if (roll >= 6 && roll < 9 && retired < 10) {
                card.status = "RETIRED";
                card.note = "Thẻ hết hạn sử dụng";
                cardRepository.save(card);
                retired++;
            }
        }

        List<VehicleRegistration> noCardRegs = new ArrayList<>();
        for (VehicleRegistration registration : activeRegistrations) {
            if (!activeVehicleCardByRegistration.containsKey(registration.id)) {
                noCardRegs.add(registration);
            }
        }
        int requestDate = 0;
        for (int i = 0; i < Math.min(9, noCardRegs.size()); i++) {
            VehicleRegistration reg = noCardRegs.get(i);
            CardRequest request = new CardRequest();
            request.residentId = reg.residentId;
            request.apartmentId = reg.apartmentId;
            request.usageType = "PARKING";
            request.vehicleRegistrationId = reg.id;
            request.status = "PENDING";
            request.note = "Đề nghị cấp thẻ xe cho phương tiện đã đăng ký";
            request.createdAt = LocalDateTime.now().minusDays(requestDate++).withHour(8).withMinute(30);
            request.updatedAt = request.createdAt;
            cardRequestRepository.save(request);
        }
        int approved = 0;
        for (VehicleRegistration registration : activeRegistrations) {
            CardAssignment assignment = activeVehicleCardByRegistration.get(registration.id);
            if (assignment == null) continue;
            if (approved >= 8) break;
            CardRequest request = new CardRequest();
            request.residentId = registration.residentId;
            request.apartmentId = registration.apartmentId;
            request.usageType = assignment.usageType;
            request.vehicleRegistrationId = registration.id;
            request.status = "APPROVED";
            request.note = "Yêu cầu cấp thẻ xe đã được duyệt";
            request.assignmentId = assignment.id;
            request.approvedBy = adminUser.id;
            request.approvedAt = assignment.issuedAt;
            request.createdAt = assignment.issuedAt.minusDays(2);
            request.updatedAt = assignment.issuedAt;
            cardRequestRepository.save(request);
            approved++;
        }
        for (int i = 9; i < Math.min(15, noCardRegs.size()); i++) {
            VehicleRegistration reg = noCardRegs.get(i);
            CardRequest request = new CardRequest();
            request.residentId = reg.residentId;
            request.apartmentId = reg.apartmentId;
            request.usageType = "PARKING";
            request.vehicleRegistrationId = reg.id;
            request.status = "REJECTED";
            request.note = "Yêu cầu cấp thẻ xe";
            request.rejectionReason = "Thông tin đăng ký xe chưa khớp với giấy tờ";
            request.approvedBy = adminUser.id;
            request.approvedAt = LocalDateTime.now().minusDays(3 + i);
            request.createdAt = LocalDateTime.now().minusDays(6 + i);
            request.updatedAt = request.approvedAt;
            cardRequestRepository.save(request);
        }
        for (int i = 15; i < Math.min(19, noCardRegs.size()); i++) {
            VehicleRegistration reg = noCardRegs.get(i);
            CardRequest request = new CardRequest();
            request.residentId = reg.residentId;
            request.apartmentId = reg.apartmentId;
            request.usageType = "MULTI_PURPOSE";
            request.vehicleRegistrationId = reg.id;
            request.status = "CANCELLED";
            request.note = "Cư dân đã hủy yêu cầu cấp thẻ";
            request.createdAt = LocalDateTime.now().minusDays(10 + i);
            request.updatedAt = LocalDateTime.now().minusDays(8 + i);
            cardRequestRepository.save(request);
        }
    }

    private void seedMaintenance() {
        String[] categories = {"ELECTRICAL", "PLUMBING", "ELEVATOR", "AIR_CONDITIONING", "STRUCTURE", "OTHER"};
        String[] titles = {
                "Rò rỉ nước tại nhà vệ sinh", "Đèn hành lang không sáng", "Thang máy dừng bất thường",
                "Điều hòa không mát", "Cửa ra vào bị kẹt", "Chập điện ổ cắm phòng khách",
                "Bồn cầu bị tắc", "Kính cửa sổ bị nứt", "Nước nóng không hoạt động",
                "Vòi sen rò rỉ", "Quạt trần kêu to", "Khóa cửa chính bị hỏng",
                "Trần thạch cao bị thấm", "Chuông báo cháy kêu liên tục"
        };
        String[] descriptions = {
                "Đề nghị ban quản lý kiểm tra và xử lý sớm.",
                "Sự cố ảnh hưởng đến sinh hoạt hàng ngày của gia đình.",
                "Hiện tượng lặp lại nhiều lần trong tuần qua.",
                "Cư dân đã tạm thời ngắt thiết bị để đảm bảo an toàn.",
                "Đề nghị kỹ thuật viên liên hệ trước khi đến kiểm tra."
        };
        String[] resolutions = {
                "Đã khắc phục và bàn giao lại cho cư dân.",
                "Đã thay thế linh kiện mới, hoạt động ổn định.",
                "Đã vệ sinh, căn chỉnh và kiểm tra vận hành.",
                "Đã xử lý xong, hướng dẫn cư dân cách phòng tránh."
        };
        for (int i = 0; i < 60; i++) {
            Apartment apartment = occupiedApartments.get(random.nextInt(occupiedApartments.size()));
            MaintenanceRequest r = new MaintenanceRequest();
            r.title = titles[random.nextInt(titles.length)];
            r.description = descriptions[random.nextInt(descriptions.length)];
            r.category = categories[random.nextInt(categories.length)];
            r.apartmentId = apartment.id;
            r.locationText = "Căn hộ " + apartment.apartmentCode + " - khu vực " + (random.nextBoolean() ? "phòng khách" : "khu vực bếp");
            int roll = random.nextInt(100);
            r.status = roll < 22 ? "PENDING" : roll < 50 ? "IN_PROGRESS" : roll < 88 ? "COMPLETED" : "CANCELLED";
            r.reportedBy = adminUser.id;
            r.createdAt = LocalDateTime.now().minusDays(random.nextInt(100)).minusHours(random.nextInt(20));
            if (!"PENDING".equals(r.status)) {
                r.handledBy = adminUser.id;
            }
            if ("COMPLETED".equals(r.status)) {
                r.completedAt = r.createdAt.plusHours(4 + random.nextInt(68));
                if (r.completedAt.isAfter(LocalDateTime.now())) r.completedAt = LocalDateTime.now().minusHours(1);
                r.resolutionNote = resolutions[random.nextInt(resolutions.length)];
            } else if ("CANCELLED".equals(r.status)) {
                r.resolutionNote = "Cư dân đã hủy yêu cầu.";
            }
            r.updatedAt = r.completedAt != null ? r.completedAt : r.createdAt.plusHours(2);
            maintenanceRepository.save(r);
        }
    }

    private void seedAnnouncements() {
        String[] titles = {
                "Bảo trì thang máy tòa A đợt 2", "Lịch kiểm tra hệ thống PCCC toàn khu",
                "Nhắc thanh toán phí dịch vụ tháng 11", "Sự kiện cộng đồng Blue Moon tháng 12",
                "Tăng cường kiểm soát khách ra vào", "Kế hoạch phun thuốc diệt côn trùng",
                "Thông báo giá điện nước kỳ mới", "Bảo trì hệ thống bơm nước tòa C",
                "Hướng dẫn đăng ký thẻ xe trực tuyến", "Ra mắt tính năng phản ánh sự cố mới",
                "Lịch nghỉ lễ của ban quản lý", "Tổng vệ sinh hành lang các tòa nhà"
        };
        String[] audiences = {"ALL", "RESIDENTS", "BUILDING", "CUSTOM"};
        for (int i = 0; i < titles.length; i++) {
            Announcement a = new Announcement();
            a.title = titles[i];
            a.content = "Ban quản lý thông báo tới quý cư dân về nội dung: " + titles[i]
                    + ". Mong quý cư dân sắp xếp thời gian và phối hợp thực hiện để đảm bảo an toàn, thuận tiện cho toàn khu.";
            a.isImportant = i < 3;
            a.audience = audiences[i % audiences.length];
            if ("BUILDING".equals(a.audience)) {
                a.targetValue = new String[]{"A", "B", "C", "D"}[i % 4];
            }
            a.status = i >= titles.length - 2 ? "DRAFT" : "PUBLISHED";
            a.publishedAt = "PUBLISHED".equals(a.status)
                    ? LocalDateTime.now().minusDays(titles.length - i).withHour(8).withMinute(0)
                    : null;
            a.createdAt = a.publishedAt != null ? a.publishedAt.minusHours(4) : LocalDateTime.now().minusDays(1);
            a.updatedAt = a.createdAt;
            a.createdBy = adminUser.id;
            announcementRepository.save(a);
            if ("PUBLISHED".equals(a.status)) {
                List<UserAccount> recipients;
                if ("RESIDENTS".equals(a.audience)) {
                    recipients = userRepository.findByRoleId(role("RESIDENT").id);
                } else {
                    recipients = userRepository.findAllByOrderByIdAsc();
                }
                for (UserAccount u : recipients) {
                    AnnouncementRecipient recipient = new AnnouncementRecipient();
                    recipient.id = new AnnouncementRecipient.AnnouncementRecipientId(a.id, u.id);
                    if (random.nextInt(100) < 48) {
                        recipient.readAt = a.publishedAt.plusHours(1 + random.nextInt(12));
                    }
                    recipientRepository.save(recipient);
                }
            }
        }
    }

    private void seedRegistrationsAndChanges() {
        List<Resident> activeResidents = allResidents.stream()
                .filter(r -> "ACTIVE".equals(r.status))
                .toList();
        for (int i = 0; i < Math.min(36, activeResidents.size()); i++) {
            Resident r = activeResidents.get((i * 7 + 3) % activeResidents.size());
            ResidenceRegistration g = new ResidenceRegistration();
            g.residentId = r.id;
            g.registrationType = i % 2 == 0 ? "TEMP_RESIDENCE" : "TEMP_ABSENCE";
            g.startDate = LocalDate.now().minusDays(5 + random.nextInt(90));
            g.endDate = i % 6 == 0 ? null : g.startDate.plusDays(15 + random.nextInt(75));
            g.otherAddress = CITIES[i % CITIES.length];
            g.reason = new String[]{"Công tác dài ngày", "Về quê thăm gia đình", "Đi học tập trung", "Du lịch kết hợp công tác"}[i % 4];
            g.recordedBy = adminUser.id;
            g.createdAt = g.startDate.minusDays(2).atStartOfDay();
            registrationRepository.save(g);
        }

        int moveIn = 0;
        for (Resident r : allResidents) {
            if (moveIn >= 18) break;
            if (!"HEAD".equals(r.relationshipToHead) || r.householdId == null) continue;
            ResidentChange c = new ResidentChange();
            c.residentId = r.id;
            c.changeDate = r.createdAt.toLocalDate();
            c.changeType = "MOVE_IN";
            c.toHouseholdId = r.householdId;
            c.note = "Chuyển đến sinh sống tại chung cư";
            c.recordedBy = adminUser.id;
            changeRepository.save(c);
            moveIn++;
        }

        int movedOut = 0;
        for (int i = familyRelations.size() - 1; i >= 0 && movedOut < 6; i -= 17) {
            ResidentApartmentRelation rel = familyRelations.get(i);
            if (!"ACTIVE".equals(rel.status) || !"FAMILY_MEMBER".equals(rel.relationshipType)) continue;
            Resident r = residentRepository.findById(rel.residentId).orElse(null);
            if (r == null || r.householdId == null || !"ACTIVE".equals(r.status)) continue;
            LocalDate endDate = LocalDate.now().minusDays(3 + movedOut * 4);
            rel.status = "ENDED";
            rel.endDate = endDate;
            relationRepository.save(rel);
            r.status = "MOVED_OUT";
            residentRepository.save(r);
            ResidentChange c = new ResidentChange();
            c.residentId = r.id;
            c.changeDate = endDate;
            c.changeType = "MOVE_OUT";
            c.fromHouseholdId = r.householdId;
            c.note = "Chuyển ra khỏi chung cư";
            c.recordedBy = adminUser.id;
            changeRepository.save(c);
            movedOut++;
        }
    }

    private void seedNotifications() {
        String[] titles = {
                "Hóa đơn tháng 11 đã được phát hành",
                "Thanh toán của bạn đã được xác nhận",
                "Yêu cầu cấp thẻ xe đang chờ xử lý",
                "Yêu cầu bảo trì đã được tiếp nhận",
                "Thông báo quan trọng từ ban quản lý",
                "Chỉ số điện nước kỳ mới đã được ghi nhận",
                "Phương tiện mới đã được đăng ký",
                "Chào mừng bạn đến với Blue Moon"
        };
        String[] contents = {
                "Hóa đơn kỳ tháng 11/2026 đã sẵn sàng. Vui lòng kiểm tra và thanh toán trước hạn.",
                "Khoản thanh toán của bạn đã được kế toán xác nhận và phân bổ vào hóa đơn.",
                "Yêu cầu cấp thẻ xe của bạn đang được ban quản lý xem xét.",
                "Yêu cầu bảo trì của bạn đã được ghi nhận và sẽ được phân công xử lý.",
                "Ban quản lý vừa đăng thông báo mới. Vui lòng xem chi tiết trong mục Thông báo.",
                "Chỉ số công tơ điện nước kỳ mới đã được cập nhật vào hệ thống.",
                "Đăng ký phương tiện của bạn đã được duyệt và đang chờ cấp thẻ.",
                "Tài khoản cư dân của bạn đã được kích hoạt trên hệ thống Blue Moon."
        };
        String[] types = {"INVOICE", "PAYMENT", "CARD_REQUEST", "MAINTENANCE", "ANNOUNCEMENT", "METER", "VEHICLE", "GENERAL"};
        String[] links = {"/invoices", "/payments", "/cards", "/maintenance", "/announcements", "/meter-readings", "/vehicles", "/"};
        List<UserAccount> users = new ArrayList<>(accounts.values());
        for (int u = 0; u < users.size(); u++) {
            UserAccount user = users.get(u);
            int count = 5 + (u % 4);
            for (int i = 0; i < count; i++) {
                UserNotification n = new UserNotification();
                n.userId = user.id;
                int idx = (u + i) % titles.length;
                n.title = titles[idx];
                n.content = contents[idx];
                n.type = types[idx];
                n.link = links[idx];
                n.createdAt = LocalDateTime.now().minusHours(i * 19L + u * 5L + random.nextInt(5));
                if (random.nextInt(100) < 45) {
                    n.readAt = n.createdAt.plusHours(1 + random.nextInt(8));
                }
                notificationRepository.save(n);
            }
        }
    }

    private void seedAuditLogs() {
        String[] actions = {"Đăng nhập hệ thống", "Tạo hóa đơn", "Ghi nhận thanh toán",
                "Tạo căn hộ", "Phân công bảo trì", "Tạo thông báo", "Duyệt chỉ số công tơ",
                "Tạo tòa nhà", "Duyệt đăng ký cư dân", "Cấp thẻ xe", "Duyệt đăng ký phương tiện"};
        String[] entities = {"AUTH", "INVOICE", "PAYMENT", "APARTMENT", "MAINTENANCE", "ANNOUNCEMENT", "METER_READING", "BUILDING", "USER", "ACCESS_CARD", "VEHICLE"};
        String[] details = {
                "Thao tác được thực hiện trên môi trường demo Blue Moon",
                "Người dùng thực hiện thành công từ giao diện quản trị",
                "Hệ thống ghi nhận thay đổi dữ liệu thành công",
                "Yêu cầu xử lý đã hoàn tất và được lưu vào nhật ký"
        };
        List<UserAccount> users = new ArrayList<>(accounts.values());
        for (int i = 0; i < 140; i++) {
            AuditLog log = new AuditLog();
            UserAccount u = users.get(random.nextInt(users.size()));
            log.userId = u.id;
            int idx = random.nextInt(actions.length);
            log.action = actions[idx];
            log.entityType = entities[idx];
            log.entityId = (long) (1 + random.nextInt(380));
            log.status = random.nextInt(100) < 92 ? "SUCCESS" : "FAILED";
            log.details = log.status.equals("FAILED") ? "Yêu cầu thất bại do dữ liệu không hợp lệ" : details[random.nextInt(details.length)];
            log.createdAt = LocalDateTime.now().minusHours(i * 5L + random.nextInt(4));
            auditLogRepository.save(log);
        }
    }

    private String personName() {
        return LAST_NAMES[random.nextInt(LAST_NAMES.length)] + " "
                + MIDDLE_NAMES[random.nextInt(MIDDLE_NAMES.length)] + " "
                + GIVEN_NAMES[random.nextInt(GIVEN_NAMES.length)];
    }

    private BigDecimal money(double value) {
        return BigDecimal.valueOf(Math.round(value)).setScale(2, RoundingMode.HALF_UP);
    }
}
