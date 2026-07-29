package com.todoapp.service;

import com.todoapp.dto.TodoDTO;
import com.todoapp.dto.StatsDTO;
import com.todoapp.model.Todo;
import com.todoapp.model.User;
import com.todoapp.repository.TodoRepository;
import com.todoapp.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class TodoService {

    private final TodoRepository todoRepository;
    private final UserRepository userRepository;

    private TodoDTO convertToDTO(Todo todo) {
        TodoDTO dto = new TodoDTO();
        dto.setId(todo.getId());
        dto.setTitle(todo.getTitle());
        dto.setDescription(todo.getDescription());
        dto.setCompleted(todo.getCompleted());
        dto.setCategory(todo.getCategory());
        dto.setPriority(todo.getPriority());
        dto.setDueDate(todo.getDueDate());
        dto.setCreatedAt(todo.getCreatedAt());
        dto.setUpdatedAt(todo.getUpdatedAt());
        if (todo.getUser() != null) {
            dto.setUserId(todo.getUser().getId());
        }
        return dto;
    }

    private Todo convertToEntity(TodoDTO dto, User user) {
        Todo todo = new Todo();
        if (dto.getId() != null) {
            todo.setId(dto.getId());
        }
        todo.setTitle(dto.getTitle());
        todo.setDescription(dto.getDescription());
        todo.setCompleted(dto.getCompleted() != null ? dto.getCompleted() : false);
        todo.setCategory(dto.getCategory() != null ? dto.getCategory() : "other");
        todo.setPriority(dto.getPriority() != null ? dto.getPriority() : "medium");
        todo.setDueDate(dto.getDueDate());
        todo.setUser(user);
        return todo;
    }

    private User resolveUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    @Transactional(readOnly = true)
    public Page<TodoDTO> getTodosByUser(String username, int page, int size,
                                         String search, String category, String priority, Boolean completed) {
        User user = resolveUser(username);
        Pageable pageable = PageRequest.of(page, size);
        return todoRepository.findFiltered(user, search, category, priority, completed, pageable)
                .map(this::convertToDTO);
    }

    @Transactional(readOnly = true)
    public TodoDTO getTodoById(Long id, String username) {
        Todo todo = todoRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Todo not found"));
        if (!todo.getUser().getUsername().equals(username)) {
            throw new RuntimeException("You don't have permission to view this todo");
        }
        return convertToDTO(todo);
    }

    @Transactional
    public TodoDTO createTodo(String username, TodoDTO dto) {
        User user = resolveUser(username);
        Todo todo = convertToEntity(dto, user);
        todo = todoRepository.save(todo);
        return convertToDTO(todo);
    }

    @Transactional
    public TodoDTO updateTodo(Long id, String username, TodoDTO dto) {
        Todo todo = todoRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Todo not found"));

        if (!todo.getUser().getUsername().equals(username)) {
            throw new RuntimeException("You don't have permission to update this todo");
        }

        todo.setTitle(dto.getTitle());
        todo.setDescription(dto.getDescription());
        if (dto.getCompleted() != null) {
            todo.setCompleted(dto.getCompleted());
        }
        if (dto.getCategory() != null) {
            todo.setCategory(dto.getCategory());
        }
        if (dto.getPriority() != null) {
            todo.setPriority(dto.getPriority());
        }
        todo.setDueDate(dto.getDueDate());

        todo = todoRepository.save(todo);
        return convertToDTO(todo);
    }

    @Transactional
    public TodoDTO toggleTodo(Long id, String username) {
        Todo todo = todoRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Todo not found"));

        if (!todo.getUser().getUsername().equals(username)) {
            throw new RuntimeException("You don't have permission to toggle this todo");
        }

        todo.setCompleted(!todo.getCompleted());
        todo = todoRepository.save(todo);
        return convertToDTO(todo);
    }

    @Transactional
    public void deleteTodo(Long id, String username) {
        Todo todo = todoRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Todo not found"));

        if (!todo.getUser().getUsername().equals(username)) {
            throw new RuntimeException("You don't have permission to delete this todo");
        }

        todoRepository.delete(todo);
    }

    @Transactional
    public void deleteCompletedTodos(String username) {
        User user = resolveUser(username);
        todoRepository.deleteByUserAndCompleted(user, true);
    }

    @Transactional(readOnly = true)
    public StatsDTO getStats(String username) {
        User user = resolveUser(username);
        long total = todoRepository.countByUser(user);
        long completed = todoRepository.countByUserAndCompleted(user, true);
        long pending = todoRepository.countByUserAndCompleted(user, false);
        return new StatsDTO(total, pending, completed);
    }
}