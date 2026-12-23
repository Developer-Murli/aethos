package com.murliworld.gatekeeper.analytics.repository;

import com.murliworld.gatekeeper.analytics.document.AccessEventDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface AccessEventRepository extends MongoRepository<AccessEventDocument, String> {


}
