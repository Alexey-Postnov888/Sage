package ru.sage.contentservice.domain.usecase;

import org.springframework.web.bind.annotation.PathVariable;
import ru.sage.contentservice.domain.model.NoteDomain;
import ru.sage.contentservice.presentation.model.NoteRequest;

import java.util.List;
import java.util.UUID;

public interface NoteUseCase {

    NoteDomain createNote(UUID projectId, UUID folderId, String userId, String title, String text);
    List<NoteDomain> getAllNotes(String userId);
    NoteDomain getNoteById(UUID id);
    NoteDomain updateNote(UUID projectId, UUID folderId, String title, String text, UUID id);
    NoteDomain changeNoteOwner(String userId, UUID id);
    UUID deleteNote(UUID id);
}

