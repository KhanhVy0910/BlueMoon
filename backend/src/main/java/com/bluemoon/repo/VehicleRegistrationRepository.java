package com.bluemoon.repo;

import com.bluemoon.domain.VehicleRegistration;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface VehicleRegistrationRepository extends JpaRepository<VehicleRegistration, Long> {
    List<VehicleRegistration> findAllByOrderByCreatedAtDesc();
    List<VehicleRegistration> findByStatus(String status);
    List<VehicleRegistration> findByResidentId(Long residentId);
    List<VehicleRegistration> findByApartmentIdAndStatus(Long apartmentId, String status);
    Optional<VehicleRegistration> findByVehicleIdAndStatus(Long vehicleId, String status);
}
