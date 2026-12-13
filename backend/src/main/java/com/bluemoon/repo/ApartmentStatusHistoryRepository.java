package com.bluemoon.repo;

import com.bluemoon.domain.ApartmentStatusHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ApartmentStatusHistoryRepository extends JpaRepository<ApartmentStatusHistory, Long> {
    List<ApartmentStatusHistory> findByApartmentIdOrderByChangedAtDesc(Long apartmentId);
}
