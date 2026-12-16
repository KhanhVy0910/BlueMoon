package com.bluemoon.repo;

import com.bluemoon.domain.VehicleRegistration;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface VehicleRegistrationRepository extends JpaRepository<VehicleRegistration, Long> {
    List<VehicleRegistration> findAllByOrderByCreatedAtDesc();
    List<VehicleRegistration> findByStatus(String status);
    List<VehicleRegistration> findByStatusOrderByCreatedAtAsc(String status);
    Optional<VehicleRegistration> findFirstByVehicleIdOrderByCreatedAtDesc(Long vehicleId);
    List<VehicleRegistration> findByResidentId(Long residentId);
    List<VehicleRegistration> findByApartmentIdAndStatus(Long apartmentId, String status);
    List<VehicleRegistration> findByApartmentIdAndStatusIn(Long apartmentId, List<String> statuses);
    List<VehicleRegistration> findByResidentIdAndStatusIn(Long residentId, List<String> statuses);
    Optional<VehicleRegistration> findByVehicleIdAndStatus(Long vehicleId, String status);
    Optional<VehicleRegistration> findFirstByVehicleIdAndStatusIn(Long vehicleId, List<String> statuses);
}
