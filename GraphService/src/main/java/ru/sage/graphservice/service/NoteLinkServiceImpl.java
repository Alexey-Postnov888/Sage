package ru.sage.graphservice.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.sage.graphservice.entity.NoteLink;
import ru.sage.graphservice.exception.InvalidCommandPayloadException;
import ru.sage.graphservice.repository.NoteLinkRepository;

import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class NoteLinkServiceImpl implements NoteLinkService {

    private final NoteLinkRepository repository;

    public NoteLinkServiceImpl(NoteLinkRepository repository) {
        this.repository = repository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<NoteLink> getProjectLinks(UUID projectId) {
        return repository.findByProjectId(projectId);
    }

    @Override
    @Transactional
    public List<NoteLink> replaceOutgoingLinks(
            UUID projectId,
            UUID sourceNoteId,
            List<UUID> targetNoteIds,
            String userId
    ) {
        repository.deleteOutgoingBySourceNote(projectId, sourceNoteId);

        Set<UUID> uniqueTargets = new LinkedHashSet<>();
        for (UUID targetId : targetNoteIds) {
            if (targetId != null && !targetId.equals(sourceNoteId)) {
                uniqueTargets.add(targetId);
            }
        }

        LocalDateTime now = LocalDateTime.now();
        for (UUID targetId : uniqueTargets) {
            repository.saveOrFindExisting(new NoteLink(
                    UUID.randomUUID(),
                    projectId,
                    sourceNoteId,
                    targetId,
                    userId,
                    null,
                    now
            ));
        }

        return repository.findByProjectId(projectId);
    }

    @Override
    @Transactional
    public NoteLink createLink(
            UUID projectId,
            UUID sourceNoteId,
            UUID targetNoteId,
            String userId,
            String label
    ) {
        if (sourceNoteId.equals(targetNoteId)) {
            throw new InvalidCommandPayloadException("Note cannot be linked to itself");
        }

        NoteLink link = new NoteLink(
                UUID.randomUUID(),
                projectId,
                sourceNoteId,
                targetNoteId,
                userId,
                label,
                LocalDateTime.now()
        );
        return repository.saveOrFindExisting(link);
    }

    @Override
    @Transactional
    public boolean deleteLink(UUID projectId, UUID sourceNoteId, UUID targetNoteId) {
        return repository.deleteByProjectAndEndpoints(projectId, sourceNoteId, targetNoteId);
    }

    @Override
    @Transactional
    public int cleanupNoteLinks(UUID noteId) {
        return repository.deleteAllForNote(noteId);
    }
}