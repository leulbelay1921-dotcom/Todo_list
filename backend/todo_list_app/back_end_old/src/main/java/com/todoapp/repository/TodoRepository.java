package com.todoapp.repository;

import com.todoapp.model.Todo;
import com.todoapp.model.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface TodoRepository extends JpaRepository<Todo, Long> {
    Page<Todo> findByUserOrderByCreatedAtDesc(User user, Pageable pageable);

    @Query("SELECT t FROM Todo t WHERE t.user = :user " +
           "AND (:search IS NULL OR :search = '' OR LOWER(t.title) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(t.description) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "AND (:category IS NULL OR :category = 'all' OR LOWER(t.category) = LOWER(:category)) " +
           "AND (:priority IS NULL OR :priority = 'all' OR LOWER(t.priority) = LOWER(:priority)) " +
           "AND (:completed IS NULL OR t.completed = :completed) " +
           "ORDER BY t.createdAt DESC")
    Page<Todo> findFiltered(
            @Param("user") User user,
            @Param("search") String search,
            @Param("category") String category,
            @Param("priority") String priority,
            @Param("completed") Boolean completed,
            Pageable pageable);

    List<Todo> findByUserAndCompleted(User user, Boolean completed);
    long countByUserAndCompleted(User user, Boolean completed);
    long countByUser(User user);

    @Modifying
    @Query("DELETE FROM Todo t WHERE t.user = :user AND t.completed = :completed")
    void deleteByUserAndCompleted(@Param("user") User user, @Param("completed") Boolean completed);
}