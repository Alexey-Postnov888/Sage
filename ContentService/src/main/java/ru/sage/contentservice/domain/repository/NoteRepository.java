package ru.sage.contentservice.domain.repository;

import ru.sage.contentservice.domain.model.NoteDomain;

import java.util.List;
import java.util.UUID;

public interface NoteRepository {

    List<NoteDomain> getAllNotes(String userId);
    NoteDomain getNoteById(UUID id);
    NoteDomain createNote(String userId, UUID projectId, UUID folderId, String title, String text);
    NoteDomain updateNote(UUID projectId, UUID folderId, String title, String text, UUID id);
    NoteDomain changeNoteOwner(String userId, UUID id);
    UUID deleteNote(UUID id);
}
