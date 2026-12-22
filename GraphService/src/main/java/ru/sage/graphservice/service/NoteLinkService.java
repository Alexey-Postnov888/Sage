package ru.sage.graphservice.service;

import ru.sage.graphservice.entity.NoteLink;

import java.util.List;
import java.util.UUID;

public interface NoteLinkService {

    List<NoteLink> getProjectLinks(UUID projectId);

    List<NoteLink> replaceOutgoingLinks(
            UUID projectId,
            UUID sourceNoteId,
            List<UUID> targetNoteIds,
            String userId
    );

    NoteLink createLink(
            UUID projectId,
            UUID sourceNoteId,
            UUID targetNoteId,
            String userId,
            String label
    );

    boolean deleteLink(UUID projectId, UUID sourceNoteId, UUID targetNoteId);

    int cleanupNoteLinks(UUID noteId);
}