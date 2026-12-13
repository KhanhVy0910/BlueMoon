package com.bluemoon.repo;

import com.bluemoon.domain.Apartment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ApartmentRepository extends JpaRepository<Apartment, Long> {
    Optional<Apartment> findByApartmentCode(String apartmentCode);
    boolean existsByApartmentCodeIgnoreCase(String apartmentCode);
    List<Apartment> findByFloorId(Long floorId);
    List<Apartment> findByFloorIdIn(Collection<Long> floorIds);
    long countByStatus(String status);
    List<Apartment> findAllByOrderByApartmentCodeAsc();
}
