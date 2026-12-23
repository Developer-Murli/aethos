package com.murliworld.gatekeeper.analytics.service;


import com.mongodb.DuplicateKeyException;
import com.murliworld.gatekeeper.analytics.document.AccessEventDocument;
import com.murliworld.gatekeeper.analytics.event.AccessEventMessage;
import com.murliworld.gatekeeper.analytics.repository.AccessEventRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Service
@Slf4j
public class AccessEventIngestService {

    private final AccessEventRepository repository;

    public AccessEventIngestService(AccessEventRepository repository) {
        this.repository = repository;
    }

    // Returns true if stored, false if it was a duplicate or an unusable event
    public boolean store(AccessEventMessage message) {
        if (message.getEventId() == null || message.getEventId().isBlank()
                || message.getOccurredAt() == null) {
            log.warn("Skipping access event without eventId or occurredAt");
            return false;
        }
        try {
            // insert(), NOT save(): save() would silently overwrite a duplicate
            repository.insert(AccessEventDocument.from(message));
            return true;
        } catch (DuplicateKeyException ex) {
            log.debug("Duplicate access event {} ignored", message.getEventId());
            return false;
        }
    }


}
