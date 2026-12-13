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
    private static final String[] LAST_NAMES = {"Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Vũ", "Đặng", "Bùi", "Đỗ", "Ngô", "Dương", "Lý"};
    private static final String[] MIDDLE_NAMES = {"Văn", "Thị", "Minh", "Quốc", "Thu", "Ngọc", "Hoàng", "Đức", "Thanh", "Gia", "Khánh", "Bảo"};
    private static final String[] GIVEN_NAMES = {"An", "Bình", "Châu", "Dũng", "Hà", "Hải", "Hiếu", "Hoa", "Hùng", "Lan", "Linh", "Long", "Mai", "Nam", "Nga", "Nhung", "Phong", "Phương", "Quân", "Sơn", "Tâm", "Thảo", "Thắng", "Trang", "Trung", "Tuấn", "Vy", "Yến"};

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
    @Autowired private AnnouncementRepository announcementRepository;
    @Autowired private AnnouncementRecipientRepository recipientRepository;
    @Autowired private MaintenanceRequestRepository maintenanceRepository;
    @Autowired private AuditLogRepository auditLogRepository;
    @Autowired private InvoiceService invoiceService;
    @Autowired private PasswordEncoder passwordEncoder;

    private final Random random = new Random(20261113);
    private final Map<Long, Meter> electricMeters = new HashMap<>();
    private final Map<Long, Meter> waterMeters = new HashMap<>();
    private final Map<Long, Resident> headResidentByApartment = new HashMap<>();
    private final List<Apartment> occupiedApartments = new ArrayList<>();
    private UserAccount adminUser;

    @Override
    public void run(String... args) {
        if (!seedEnabled) return;
        if (buildingRepository.count() > 0) return;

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
        seedAuditLogs();
    }

    private Role role(String code) {
        return roleRepository.findByCode(code).orElseThrow();
    }

    private void seedBuildingsAndApartments() {
        String[][] data = {
                {"A", "Blue Moon Alpha"},
                {"B", "Blue Moon Beta"},
                {"C", "Blue Moon Gamma"}
        };
        int unitIndex = 0;
        for (String[] b : data) {
            Building building = new Building();
            building.code = b[0];
            building.name = b[1];
            building.note = "Chung cư Blue Moon - tòa " + b[0];
            buildingRepository.save(building);
            for (int floorNo = 1; floorNo <= 6; floorNo++) {
                Floor floor = new Floor();
                floor.buildingId = building.id;
                floor.floorNumber = floorNo;
                floorRepository.save(floor);
                for (int unit = 1; unit <= 8; unit++) {
                    Apartment apartment = new Apartment();
                    apartment.apartmentCode = b[0] + "-" + floorNo + String.format("%02d", unit);
                    apartment.floorId = floor.id;
                    apartment.apartmentType = unit <= 2 ? "Studio" : unit <= 5 ? "2 phòng ngủ" : unit <= 7 ? "3 phòng ngủ" : "Penthouse";
                    apartment.area = BigDecimal.valueOf(unit <= 2 ? 45 + random.nextInt(8)
                            : unit <= 5 ? 68 + random.nextInt(15)
                            : unit <= 7 ? 92 + random.nextInt(17)
                            : 135 + random.nextInt(26));
                    int roll = random.nextInt(100);
                    apartment.status = roll < 82 ? "OCCUPIED" : roll < 92 ? "VACANT" : "MAINTENANCE";
                    apartmentRepository.save(apartment);
                    if ("OCCUPIED".equals(apartment.status)) {
                        occupiedApartments.add(apartment);
                    }
                    unitIndex++;
                }
            }
        }
        if (occupiedApartments.size() > 0) {
            Apartment main = occupiedApartments.get(0);
            main.apartmentCode = "A-1205";
            apartmentRepository.save(main);
        }
    }

    private void seedFeeTypes() {
        fee("FEE-MGMT", "Phí quản lý", "MANDATORY", "PER_AREA", "APARTMENT", null, null, "m²", 8000);
        fee("FEE-ELECTRIC", "Tiền điện", "MANDATORY", "PER_USAGE", "METER", "ELECTRICITY", null, "kWh", 3500);
        fee("FEE-WATER", "Tiền nước", "MANDATORY", "PER_USAGE", "METER", "WATER", null, "m³", 12000);
        fee("FEE-MOTO", "Phí gửi xe máy", "MANDATORY", "PER_QUANTITY", "VEHICLE", null, "MOTORBIKE", "xe/tháng", 120000);
        fee("FEE-CAR", "Phí gửi ô tô", "MANDATORY", "PER_QUANTITY", "VEHICLE", null, "CAR", "xe/tháng", 1200000);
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
        for (int i = 0; i < 6; i++) {
            YearMonth ym = YearMonth.of(2026, 5 + i);
            BillingPeriod p = new BillingPeriod();
            p.code = ym.format(DateTimeFormatter.ofPattern("yyyyMM"));
            p.name = "Tháng " + ym.format(DateTimeFormatter.ofPattern("MM/yyyy"));
            p.startDate = ym.atDay(1);
            p.endDate = ym.atEndOfMonth();
            p.dueDate = ym.atEndOfMonth().plusDays(15);
            p.status = i == 5 ? "OPEN" : "CLOSED";
            periods.add(periodRepository.save(p));
        }
        return periods;
    }

    private void seedHouseholdsAndResidents() {
        int residentSeq = 1;
        int mainApartmentIndex = 0;
        for (int i = 0; i < occupiedApartments.size(); i++) {
            Apartment apartment = occupiedApartments.get(i);
            Household household = new Household();
            household.householdCode = "H-" + apartment.apartmentCode;
            household.apartmentId = apartment.id;
            householdRepository.save(household);

            String headName = i == mainApartmentIndex ? "Nguyễn Minh Anh" : personName();
            Resident head = resident(residentSeq++, headName, "090" + String.format("%07d", random.nextInt(10_000_000)),
                    "resident" + residentSeq + "@bluemoon.vn", household.id,
                    "HEAD", random.nextInt(100) < 70 ? "OWNER" : "TENANT", LocalDate.now().minusMonths(6 + random.nextInt(40)));
            headResidentByApartment.put(apartment.id, head);
            ResidentApartmentRelation relation = new ResidentApartmentRelation();
            relation.residentId = head.id;
            relation.apartmentId = apartment.id;
            relation.relationshipType = "OWNER".equals(head.relationshipToHead) ? "OWNER" : "TENANT";
            relation.startDate = head.createdAt.toLocalDate();
            relationRepository.save(relation);

            if (random.nextInt(100) < 35) {
                resident(residentSeq++, personName(), "090" + String.format("%07d", random.nextInt(10_000_000)),
                        "member" + residentSeq + "@bluemoon.vn", household.id,
                        random.nextBoolean() ? "SPOUSE" : "CHILD",
                        "FAMILY_MEMBER", LocalDate.now().minusMonths(2 + random.nextInt(30)));
            }
        }

        seedUsers();

        Resident mainResident = headResidentByApartment.get(occupiedApartments.get(mainApartmentIndex).id);
        if (mainResident != null) {
            mainResident.userId = userRepository
                    .findByUsernameIgnoreCaseOrEmailIgnoreCase("resident", "resident").map(u -> u.id).orElse(null);
            residentRepository.save(mainResident);
        }
    }

    private void seedUsers() {
        String password = passwordEncoder.encode("123456");
        adminUser = account("admin", "admin@bluemoon.vn", "Nguyễn Hoàng Minh", "0911000001", role("ADMIN"), password);
        account("ketoan", "ketoan@bluemoon.vn", "Lê Thị Mai", "0911000003", role("ACCOUNTANT"), password);
        account("resident", "resident@bluemoon.vn", "Nguyễn Minh Anh", "0901234567", role("RESIDENT"), password);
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
        return userRepository.save(u);
    }

    private Resident resident(int seq, String name, String phone, String email, Long householdId,
                              String relationship, String relationType, LocalDate start) {
        Resident r = new Resident();
        r.residentCode = "R-" + String.format("%05d", seq);
        r.householdId = householdId;
        r.fullName = name;
        r.phone = phone;
        r.email = email;
        r.relationshipToHead = relationship;
        r.residenceType = "PERMANENT";
        r.status = "ACTIVE";
        r.createdAt = start.atStartOfDay();
        residentRepository.save(r);
        if (!"HEAD".equals(relationship)) {
            ResidentApartmentRelation rel = new ResidentApartmentRelation();
            rel.residentId = r.id;
            rel.apartmentId = householdRepository.findById(householdId).map(h -> h.apartmentId).orElse(null);
            rel.relationshipType = "FAMILY_MEMBER";
            rel.startDate = start;
            relationRepository.save(rel);
        }
        return r;
    }

    private void seedMetersAndReadings(List<BillingPeriod> periods) {
        int meterSeq = 1;
        for (Apartment apartment : occupiedApartments) {
            Meter electric = meter(meterSeq++, apartment.id, "ELECTRICITY", 1000 + random.nextInt(1500));
            Meter water = meter(meterSeq++, apartment.id, "WATER", 100 + random.nextInt(300));
            electricMeters.put(apartment.id, electric);
            waterMeters.put(apartment.id, water);
            double e = electric.initialReading.doubleValue();
            double w = water.initialReading.doubleValue();
            for (int i = 0; i < periods.size(); i++) {
                BillingPeriod period = periods.get(i);
                double eUsage = 70 + random.nextInt(220);
                double wUsage = 5 + random.nextInt(28);
                reading(electric, period, e, e + eUsage, i == 5);
                reading(water, period, w, w + wUsage, i == 5);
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
        return meterRepository.save(m);
    }

    private void reading(Meter meter, BillingPeriod period, double start, double end, boolean current) {
        MeterReading r = new MeterReading();
        r.meterId = meter.id;
        r.billingPeriodId = period.id;
        r.startReading = BigDecimal.valueOf(start).setScale(2, RoundingMode.HALF_UP);
        r.endReading = BigDecimal.valueOf(end).setScale(2, RoundingMode.HALF_UP);
        r.consumption = r.endReading.subtract(r.startReading).setScale(2, RoundingMode.HALF_UP);
        r.readingDate = period.startDate.plusDays(3);
        r.status = "VERIFIED";
        r.recordedBy = adminUser.id;
        r.verifiedBy = adminUser.id;
        r.verifiedAt = r.readingDate.atTime(9, 0);
        readingRepository.save(r);
    }

    private void seedVehicles() {
        int seq = 1;
        for (Apartment apartment : occupiedApartments) {
            Resident head = headResidentByApartment.get(apartment.id);
            if (head == null) continue;
            if (random.nextInt(100) < 55) {
                Vehicle v = vehicle(seq++, "MOTORBIKE", "29B-" + String.format("%05d", seq));
                registration(v, head, apartment);
            }
            if (random.nextInt(100) < 18) {
                Vehicle v = vehicle(seq++, "CAR", "30A-" + String.format("%05d", seq));
                registration(v, head, apartment);
            }
        }
    }

    private Vehicle vehicle(int seq, String type, String plate) {
        Vehicle v = new Vehicle();
        v.licensePlate = plate;
        v.vehicleType = type;
        v.brand = "CAR".equals(type) ? "Toyota" : "Honda";
        v.color = new String[]{"Đen", "Trắng", "Xám", "Đỏ"}[random.nextInt(4)];
        return vehicleRepository.save(v);
    }

    private void registration(Vehicle vehicle, Resident resident, Apartment apartment) {
        VehicleRegistration r = new VehicleRegistration();
        r.vehicleId = vehicle.id;
        r.residentId = resident.id;
        r.apartmentId = apartment.id;
        r.startDate = LocalDate.now().minusMonths(1 + random.nextInt(12));
        r.status = "ACTIVE";
        r.createdBy = adminUser.id;
        r.approvedBy = adminUser.id;
        r.approvedAt = r.startDate.atTime(9, 0);
        vehicleRegistrationRepository.save(r);
    }

    private void seedInvoicesAndPayments(List<BillingPeriod> periods) {
        for (BillingPeriod period : periods) {
            invoiceService.generate(period, occupiedApartments, adminUser.id);
            for (Invoice invoice : invoiceRepository.findByBillingPeriodId(period.id)) {
                if ("CANCELLED".equals(invoice.status)) continue;
                invoice.status = "ISSUED";
                invoice.issuedBy = adminUser.id;
                invoice.issuedAt = period.startDate.plusDays(5).atTime(10, 0);
                invoiceRepository.save(invoice);
            }
        }
        seedPayments();
    }

    @Autowired private InvoiceRepository invoiceRepository;
    @Autowired private InvoiceItemRepository invoiceItemRepository;
    @Autowired private PaymentRepository paymentRepository;
    @Autowired private PaymentAllocationRepository allocationRepository;

    private void seedPayments() {
        int seq = 1;
        for (Invoice invoice : invoiceRepository.findAll()) {
            if (!"ISSUED".equals(invoice.status)) continue;
            int roll = random.nextInt(100);
            BigDecimal total = invoice.totalAmount;
            BigDecimal amount;
            if (roll < 70) {
                amount = total;
            } else if (roll < 88) {
                amount = total.multiply(BigDecimal.valueOf(0.3 + random.nextDouble() * 0.4))
                        .setScale(2, RoundingMode.HALF_UP);
            } else {
                continue;
            }
            Payment payment = new Payment();
            payment.paymentNumber = "PAY-2026-" + String.format("%05d", seq++);
            payment.paymentMethod = random.nextBoolean() ? "CASH" : "BANK_TRANSFER";
            payment.amount = amount;
            payment.status = "CONFIRMED";
            payment.paidAt = invoice.issuedAt == null ? LocalDateTime.now() : invoice.issuedAt.plusDays(2);
            payment.createdBy = adminUser.id;
            payment.confirmedBy = adminUser.id;
            payment.confirmedAt = payment.paidAt;
            payment.note = "Thanh toán hóa đơn " + invoice.invoiceNumber;
            paymentRepository.save(payment);

            PaymentAllocation allocation = new PaymentAllocation();
            allocation.id = new PaymentAllocation.PaymentAllocationId(payment.id, invoice.id);
            allocation.amount = amount;
            allocationRepository.save(allocation);

            invoice.status = amount.compareTo(total) >= 0 ? "PAID" : "PARTIALLY_PAID";
            invoiceRepository.save(invoice);
        }
    }

    private void seedAccessCards() {
        int seq = 1;
        for (int i = 0; i < 20; i++) {
            AccessCard card = new AccessCard();
            card.cardCode = "CARD-" + String.format("%04d", seq++);
            card.status = "AVAILABLE";
            cardRepository.save(card);
        }
        List<AccessCard> cards = cardRepository.findAllByOrderByCardCodeAsc();
        int idx = 0;
        for (Apartment apartment : occupiedApartments) {
            if (idx >= cards.size()) break;
            Resident head = headResidentByApartment.get(apartment.id);
            if (head == null || random.nextInt(100) > 40) continue;
            VehicleRegistration vr = vehicleRegistrationRepository.findByResidentId(head.id).stream()
                    .filter(r -> "ACTIVE".equals(r.status)).findFirst().orElse(null);
            String usage = vr == null ? "ELEVATOR" : (random.nextBoolean() ? "PARKING" : "MULTI_PURPOSE");
            AccessCard card = cards.get(idx++);
            CardAssignment assignment = new CardAssignment();
            assignment.cardId = card.id;
            assignment.residentId = head.id;
            assignment.apartmentId = apartment.id;
            assignment.usageType = usage;
            assignment.vehicleRegistrationId = "ELEVATOR".equals(usage) ? null : vr.id;
            assignment.issuedBy = adminUser.id;
            assignmentRepository.save(assignment);
            card.status = "ACTIVE";
            cardRepository.save(card);
        }
    }

    private void seedMaintenance() {
        String[] categories = {"ELECTRICAL", "PLUMBING", "ELEVATOR", "AIR_CONDITIONING", "STRUCTURE", "OTHER"};
        String[] statuses = {"PENDING", "IN_PROGRESS", "COMPLETED", "CANCELLED"};
        String[] titles = {
                "Rò rỉ nước tại nhà vệ sinh", "Đèn hành lang không sáng", "Thang máy dừng bất thường",
                "Điều hòa không mát", "Cửa ra vào bị kẹt", "Chập điện ổ cắm phòng khách",
                "Bồn cầu bị tắc", "Kính cửa sổ bị nứt", "Nước nóng không hoạt động"
        };
        for (int i = 0; i < 22; i++) {
            Apartment apartment = occupiedApartments.get(random.nextInt(occupiedApartments.size()));
            Resident head = headResidentByApartment.get(apartment.id);
            MaintenanceRequest r = new MaintenanceRequest();
            r.title = titles[random.nextInt(titles.length)];
            r.description = "Đề nghị ban quản lý kiểm tra và xử lý sớm.";
            r.category = categories[random.nextInt(categories.length)];
            r.apartmentId = apartment.id;
            r.locationText = "Căn hộ " + apartment.apartmentCode;
            r.status = statuses[random.nextInt(statuses.length)];
            r.reportedBy = adminUser.id;
            r.handledBy = adminUser.id;
            r.createdAt = LocalDateTime.now().minusDays(random.nextInt(40));
            if ("COMPLETED".equals(r.status)) {
                r.completedAt = r.createdAt.plusHours(8 + random.nextInt(48));
                r.resolutionNote = "Đã khắc phục và bàn giao lại cho cư dân.";
            }
            maintenanceRepository.save(r);
        }
    }

    private void seedAnnouncements() {
        String[] titles = {
                "Bảo trì thang máy tòa B", "Lịch kiểm tra hệ thống PCCC toàn khu",
                "Nhắc thanh toán phí dịch vụ tháng 11", "Sự kiện cộng đồng Blue Moon",
                "Tăng cường kiểm soát khách ra vào", "Kế hoạch phun thuốc diệt côn trùng"
        };
        Long residentRoleId = role("RESIDENT").id;
        for (int i = 0; i < titles.length; i++) {
            Announcement a = new Announcement();
            a.title = titles[i];
            a.content = "Ban quản lý thông báo tới quý cư dân về nội dung: " + titles[i]
                    + ". Mong quý cư dân sắp xếp và phối hợp thực hiện.";
            a.isImportant = i < 2;
            a.audience = i % 2 == 0 ? "ALL" : "RESIDENTS";
            a.status = i == titles.length - 1 ? "DRAFT" : "PUBLISHED";
            a.publishedAt = "PUBLISHED".equals(a.status)
                    ? LocalDateTime.now().minusDays(titles.length - i) : null;
            a.createdBy = adminUser.id;
            announcementRepository.save(a);
            if ("PUBLISHED".equals(a.status)) {
                List<UserAccount> recipients = "RESIDENTS".equals(a.audience)
                        ? userRepository.findByRoleId(residentRoleId)
                        : userRepository.findAllByOrderByIdAsc();
                for (UserAccount u : recipients) {
                    AnnouncementRecipient recipient = new AnnouncementRecipient();
                    recipient.id = new AnnouncementRecipient.AnnouncementRecipientId(a.id, u.id);
                    if (random.nextInt(100) < 50) {
                        recipient.readAt = a.publishedAt.plusHours(1);
                    }
                    recipientRepository.save(recipient);
                }
            }
        }
    }

    private void seedRegistrationsAndChanges() {
        List<Resident> residents = residentRepository.findAllByOrderByFullNameAsc();
        for (int i = 0; i < Math.min(6, residents.size()); i++) {
            Resident r = residents.get(i);
            ResidenceRegistration g = new ResidenceRegistration();
            g.residentId = r.id;
            g.registrationType = i % 2 == 0 ? "TEMP_RESIDENCE" : "TEMP_ABSENCE";
            g.startDate = LocalDate.now().minusDays(10 + i);
            g.endDate = LocalDate.now().plusDays(20 + i);
            g.otherAddress = "Quận " + (i + 1) + ", Hà Nội";
            g.reason = "Công tác / về quê";
            g.recordedBy = adminUser.id;
            registrationRepository.save(g);
        }
        for (int i = 0; i < Math.min(4, residents.size()); i++) {
            Resident r = residents.get(i);
            if (!"HEAD".equals(r.relationshipToHead) || r.householdId == null) continue;
            ResidentChange c = new ResidentChange();
            c.residentId = r.id;
            c.changeDate = LocalDate.now().minusDays(5 + i);
            c.changeType = "MOVE_IN";
            c.toHouseholdId = r.householdId;
            c.note = "Chuyển đến chung cư";
            c.recordedBy = adminUser.id;
            changeRepository.save(c);
        }
    }

    private void seedAuditLogs() {
        String[] actions = {"Đăng nhập hệ thống", "Tạo hóa đơn", "Ghi nhận thanh toán",
                "Tạo căn hộ", "Phân công bảo trì", "Tạo thông báo", "Duyệt chỉ số công tơ"};
        String[] entities = {"AUTH", "INVOICE", "PAYMENT", "APARTMENT", "MAINTENANCE", "ANNOUNCEMENT", "METER_READING"};
        for (int i = 0; i < 30; i++) {
            AuditLog log = new AuditLog();
            log.userId = adminUser.id;
            log.action = actions[random.nextInt(actions.length)];
            log.entityType = entities[random.nextInt(entities.length)];
            log.entityId = (long) (1 + random.nextInt(100));
            log.status = "SUCCESS";
            log.details = "Thao tác được thực hiện trên môi trường demo Blue Moon";
            log.createdAt = LocalDateTime.now().minusHours(i * 4L + random.nextInt(3));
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
