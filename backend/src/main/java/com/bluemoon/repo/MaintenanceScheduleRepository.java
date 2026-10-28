package com.bluemoon.repo;

import com.bluemoon.domain.MaintenanceSchedule;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MaintenanceScheduleRepository extends JpaRepository<MaintenanceSchedule, Long> {
    List<MaintenanceSchedule> findByFacilityIdOrderByScheduledAtDesc(Long facilityId);
    List<MaintenanceSchedule> findByAssignedToOrderByScheduledAtAsc(String assignedTo);
}
