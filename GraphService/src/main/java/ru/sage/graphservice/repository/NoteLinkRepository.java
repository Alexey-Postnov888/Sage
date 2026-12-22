package ru.sage.graphservice.repository;

import ru.sage.graphservice.entity.NoteLink;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface NoteLinkRepository {

    List<NoteLink> findByProjectId(UUID projectId);

    Optional<NoteLink> findByProjectAndEndpoints(UUID projectId, UUID sourceNoteId, UUID targetNoteId);

    NoteLink saveOrFindExisting(NoteLink link);

    void deleteOutgoingBySourceNote(UUID projectId, UUID sourceNoteId);

    boolean deleteByProjectAndEndpoints(UUID projectId, UUID sourceNoteId, UUID targetNoteId);

    int deleteAllForNote(UUID noteId);
}