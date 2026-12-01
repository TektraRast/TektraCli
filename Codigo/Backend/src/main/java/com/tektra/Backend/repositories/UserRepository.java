package com.tektra.Backend.repositories;

import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.domain.user.UserRole;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {
    UserDetails findByLogin(String login);
    boolean existsByLogin(String login);
    Optional<User> findById(UUID id);
    List<User> findAllByOrderByCreatedAtDesc();
    Page<User> findAllByOrderByCreatedAtDesc(Pageable pageable);

    @Query("SELECT u FROM users u WHERE " +
            "(:name IS NULL OR LOWER(u.name) LIKE LOWER(CONCAT('%', :name, '%'))) AND " +
            "(:login IS NULL OR LOWER(u.login) LIKE LOWER(CONCAT('%', :login, '%'))) AND " +
            "(:role IS NULL OR u.role = :role) " +
            "ORDER BY u.createdAt DESC")
    Page<User> search(
            @Param("name") String name,
            @Param("login") String login,
            @Param("role") UserRole role,
            Pageable pageable
    );
}
