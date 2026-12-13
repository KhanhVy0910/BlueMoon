package com.bluemoon.repo;

import com.bluemoon.domain.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserAccountRepository extends JpaRepository<UserAccount, Long> {
    Optional<UserAccount> findByUsernameIgnoreCaseOrEmailIgnoreCase(String username, String email);
    boolean existsByUsernameIgnoreCase(String username);
    boolean existsByEmailIgnoreCase(String email);
    List<UserAccount> findByRoleId(Long roleId);
    long countByRoleId(Long roleId);
    List<UserAccount> findAllByOrderByIdAsc();
}
