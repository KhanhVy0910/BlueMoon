package com.bluemoon.repo;

import com.bluemoon.domain.MaintenanceRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MaintenanceRequestRepository extends JpaRepository<MaintenanceRequest, Long> {
    List<MaintenanceRequest> findAllByOrderByCreatedAtDesc();
    List<MaintenanceRequest> findByStatus(String status);
    List<MaintenanceRequest> findByReportedByOrderByCreatedAtDesc(Long reportedBy);
    List<MaintenanceRequest> findByApartmentIdOrderByCreatedAtDesc(Long apartmentId);
}
