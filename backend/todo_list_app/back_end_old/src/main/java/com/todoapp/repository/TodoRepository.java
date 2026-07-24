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
    // ለ Pagination የተስተካከለው method
    Page<Todo> findByUserOrderByCreatedAtDesc(User user, Pageable pageable);
    
    List<Todo> findByUserAndCompleted(User user, Boolean completed);
    long countByUserAndCompleted(User user, Boolean completed);
    long countByUser(User user);

    @Modifying
    @Query("DELETE FROM Todo t WHERE t.user = :user AND t.completed = :completed")
    void deleteByUserAndCompleted(@Param("user") User user, @Param("completed") Boolean completed);
}