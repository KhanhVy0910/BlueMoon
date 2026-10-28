package com.bluemoon.repo;

import com.bluemoon.domain.MaintenanceRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MaintenanceRequestRepository extends JpaRepository<MaintenanceRequest, Long> {
    List<MaintenanceRequest> findByApartmentIdOrderByCreatedAtDesc(Long apartmentId);
    List<MaintenanceRequest> findByAssignedToOrderByCreatedAtDesc(String assignedTo);
    boolean existsByCode(String code);
}
