package ru.sage.contentservice.domain.usecase.impl;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import ru.sage.contentservice.domain.model.NoteDomain;
import ru.sage.contentservice.domain.repository.NoteRepository;
//import ru.sage.contentservice.domain.security.CurrentUserProvider;
import ru.sage.contentservice.domain.usecase.NoteUseCase;

import java.util.List;
import java.util.UUID;

@Service
public class NoteUseCaseImpl implements NoteUseCase {

//    private final CurrentUserProvider userProvider;
    private final NoteRepository repository;
    
    @Autowired
    NoteUseCaseImpl(
//            CurrentUserProvider userProvider,
            NoteRepository repository) {

//        this.userProvider = userProvider;
        this.repository = repository;
    }

    @Override
    public NoteDomain createNote(UUID projectId, UUID folderId, String userId, String title, String text) {
//        String userId = userProvider.getCurrentUserId();
        return repository.createNote(userId, projectId, folderId, title, text);
    }

    @Override
    public List<NoteDomain> getAllNotes(String userId) {
        return repository.getAllNotes(userId);
    }

    @Override
    public NoteDomain getNoteById(UUID id) {
        return repository.getNoteById(id);
    }

    @Override
    public NoteDomain updateNote(UUID projectId, UUID folderId, String title, String text, UUID id) {
        return repository.updateNote(projectId, folderId, title, text, id);
    }

    @Override
    public NoteDomain changeNoteOwner(String userId, UUID id) {
        var note = repository.getNoteById(id);
        if (note == null) return null;

//        String currentUser = userProvider.getCurrentUserId();
//        if (currentUser == null || !currentUser.equals(note.userId())) return null;

        return repository.changeNoteOwner(userId, id);
    }

    @Override
    public UUID deleteNote(UUID id) {
        return repository.deleteNote(id);
    }
}
