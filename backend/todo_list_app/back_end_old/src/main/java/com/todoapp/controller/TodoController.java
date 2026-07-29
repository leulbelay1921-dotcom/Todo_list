package com.todoapp.controller;

import com.todoapp.dto.StatsDTO;
import com.todoapp.dto.TodoDTO;
import com.todoapp.service.TodoService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;

@RestController
@RequestMapping("/api/todos")
@CrossOrigin(
    origins = {"http://localhost:4200"}, 
    allowedHeaders = "*", 
    methods = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.PATCH, RequestMethod.DELETE, RequestMethod.OPTIONS},
    allowCredentials = "true"
)
public class TodoController {

    private final TodoService todoService;

    @Autowired
    public TodoController(TodoService todoService) {
        this.todoService = todoService;
    }

   private String extractUsername(Principal principal,
                               @AuthenticationPrincipal UserDetails userDetails) {

    if (userDetails != null) {
        return userDetails.getUsername();
    }

    if (principal != null) {
        return principal.getName();
    }

    throw new RuntimeException("User is not authenticated");
}
        // Ensure this fallback user actually exists in your database table
    

    @GetMapping
    public ResponseEntity<Page<TodoDTO>> getAllTodos(
            Principal principal,
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) Boolean completed
    ) {
        String username = extractUsername(principal, userDetails);
        Page<TodoDTO> todos = todoService.getTodosByUser(username, page, size, search, category, priority, completed);
        return ResponseEntity.ok(todos);
    }

    @GetMapping("/{id}")
    public ResponseEntity<TodoDTO> getTodoById(
            @PathVariable Long id,
            Principal principal,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        String username = extractUsername(principal, userDetails);
        TodoDTO todo = todoService.getTodoById(id, username);
        return ResponseEntity.ok(todo);
    }

    @PostMapping
    public ResponseEntity<TodoDTO> createTodo(
            @Valid @RequestBody TodoDTO todoDTO, 
            Principal principal,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        String username = extractUsername(principal, userDetails);
        TodoDTO savedTodo = todoService.createTodo(username, todoDTO);
        return new ResponseEntity<>(savedTodo, HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    public ResponseEntity<TodoDTO> updateTodo(
            @PathVariable Long id,
            @Valid @RequestBody TodoDTO todoDTO,
            Principal principal,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        String username = extractUsername(principal, userDetails);
        TodoDTO updatedTodo = todoService.updateTodo(id, username, todoDTO);
        return ResponseEntity.ok(updatedTodo);
    }

    @PatchMapping("/{id}/toggle")
    public ResponseEntity<TodoDTO> toggleTodo(
            @PathVariable Long id, 
            Principal principal,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        String username = extractUsername(principal, userDetails);
        TodoDTO toggledTodo = todoService.toggleTodo(id, username);
        return ResponseEntity.ok(toggledTodo);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTodo(
            @PathVariable Long id, 
            Principal principal,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        String username = extractUsername(principal, userDetails);
        todoService.deleteTodo(id, username);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/completed")
    public ResponseEntity<Void> deleteCompletedTodos(
            Principal principal,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        String username = extractUsername(principal, userDetails);
        todoService.deleteCompletedTodos(username);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/stats")
    public ResponseEntity<StatsDTO> getStats(
            Principal principal,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        String username = extractUsername(principal, userDetails);
        StatsDTO stats = todoService.getStats(username);
        return ResponseEntity.ok(stats);
    }
}