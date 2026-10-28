package com.bluemoon.repo;

import com.bluemoon.domain.Vehicle;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface VehicleRepository extends JpaRepository<Vehicle, Long> {
    List<Vehicle> findByApartmentId(Long apartmentId);
    long countByApartmentIdAndVehicleTypeAndStatus(Long apartmentId, String vehicleType, String status);
}
