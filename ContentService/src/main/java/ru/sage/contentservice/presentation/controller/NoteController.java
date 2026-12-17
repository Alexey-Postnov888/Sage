package ru.sage.contentservice.presentation.controller;

import lombok.experimental.ExtensionMethod;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
//import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import ru.sage.contentservice.domain.usecase.NoteUseCase;
import ru.sage.contentservice.presentation.mapper.NoteMapper;
import ru.sage.contentservice.presentation.model.FolderResponse;
import ru.sage.contentservice.presentation.model.NoteRequest;
import ru.sage.contentservice.presentation.model.NoteResponse;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/notes")
@ExtensionMethod(NoteMapper.class)
public class NoteController {

    private final NoteUseCase noteUseCase;

    @Autowired
    NoteController(NoteUseCase noteUseCase) {
        this.noteUseCase = noteUseCase;
    }

    //TODO сделать проверку на доступ глубже
    @GetMapping("/")
    public ResponseEntity<List<NoteResponse>> getAllNotes(@RequestParam String userId) {

        var notes = noteUseCase.getAllNotes(userId).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(notes));
    }

//    @PreAuthorize("@accessSecurity.hasRoleInNoteProject(#note_id, 'OWNER', 'EDITOR', 'VIEWER')")
    @GetMapping("/{note_id}")
    public ResponseEntity<NoteResponse> getNoteById(@PathVariable UUID note_id) {
        var note = noteUseCase.getNoteById(note_id).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(note));
    }

//    @PreAuthorize("@accessSecurity.hasRoleInProject(#note.projectId(), 'OWNER', 'EDITOR')")
    @PostMapping("/create")
    public ResponseEntity<NoteResponse> createNote(
            @RequestBody NoteRequest note
    ) {
        var created = noteUseCase.createNote(note.projectId(), note.folderId(), note.userId(), note.title(), note.text()).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(created));
    }

//    @PreAuthorize("@accessSecurity.hasRoleInProject(#note.projectId(), 'OWNER', 'EDITOR')")
    @PostMapping("/update/{note_id}")
    public ResponseEntity<NoteResponse> updateNote(@RequestBody NoteRequest note, @PathVariable UUID note_id) {
        var updated = noteUseCase.updateNote(note.projectId(), note.folderId(), note.title(), note.text(), note_id).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(updated));
    }

    @PostMapping("/update-owner/{note_id}")
    public ResponseEntity<NoteResponse> changeNoteOwner(@RequestBody String userId, @PathVariable UUID note_id) {
        var updated = noteUseCase.changeNoteOwner(userId, note_id).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(updated));
    }

//    @PreAuthorize("@accessSecurity.hasRoleInNoteProject(#note_id, 'OWNER', 'EDITOR')")
    @DeleteMapping("/delete/{note_id}")
    public ResponseEntity<UUID> deleteNote(@PathVariable UUID note_id) {

        UUID id = noteUseCase.deleteNote(note_id);
        return ResponseEntity.of(Optional.ofNullable(id));
    }
}
