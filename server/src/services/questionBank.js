// Question bank organized by role and category
const questionBank = {
    'frontend developer': {
        technical: [
            { text: 'Explain the Virtual DOM in React and how it improves performance compared to direct DOM manipulation.', difficulty: 'medium', expectedTopics: ['virtual dom', 'reconciliation', 'diffing', 'performance', 'batch updates'] },
            { text: 'What are React hooks? Explain useState, useEffect, and useContext with practical examples.', difficulty: 'easy', expectedTopics: ['hooks', 'useState', 'useEffect', 'useContext', 'functional components'] },
            { text: 'How would you optimize the performance of a React application that renders thousands of list items?', difficulty: 'hard', expectedTopics: ['virtualization', 'memoization', 'React.memo', 'useMemo', 'useCallback', 'pagination', 'windowing'] },
            { text: 'Explain CSS specificity rules and how the cascade determines which styles are applied to an element.', difficulty: 'medium', expectedTopics: ['specificity', 'inline', 'id', 'class', 'element', 'important', 'cascade'] },
            { text: 'What is the difference between server-side rendering (SSR) and client-side rendering (CSR)? When would you choose each approach?', difficulty: 'hard', expectedTopics: ['ssr', 'csr', 'seo', 'performance', 'time to interactive', 'next.js', 'hydration'] },
        ],
        behavioral: [
            { text: 'Tell me about a time when you had to refactor a large codebase. What was your approach and what challenges did you face?', difficulty: 'medium', expectedTopics: ['planning', 'incremental', 'testing', 'communication', 'documentation'] },
            { text: 'Describe a situation where you disagreed with a design decision. How did you handle it?', difficulty: 'medium', expectedTopics: ['communication', 'compromise', 'data-driven', 'empathy', 'outcome'] },
            { text: 'How do you stay updated with the rapidly evolving frontend ecosystem?', difficulty: 'easy', expectedTopics: ['learning', 'community', 'blogs', 'conferences', 'side projects'] },
        ],
        system_design: [
            { text: 'Design a real-time collaborative text editor like Google Docs. Discuss the frontend architecture.', difficulty: 'hard', expectedTopics: ['websockets', 'operational transform', 'crdt', 'conflict resolution', 'state management'] },
            { text: 'How would you architect a component library that can be shared across multiple teams and projects?', difficulty: 'hard', expectedTopics: ['design system', 'versioning', 'documentation', 'accessibility', 'theming', 'monorepo'] },
        ]
    },
    'backend developer': {
        technical: [
            { text: 'Explain the event loop in Node.js. How does it handle asynchronous operations?', difficulty: 'medium', expectedTopics: ['event loop', 'call stack', 'callback queue', 'microtasks', 'libuv', 'non-blocking'] },
            { text: 'What are the differences between SQL and NoSQL databases? When would you choose each?', difficulty: 'medium', expectedTopics: ['relational', 'document', 'acid', 'base', 'scalability', 'schema', 'joins'] },
            { text: 'How would you implement rate limiting in a REST API? Discuss different strategies.', difficulty: 'hard', expectedTopics: ['token bucket', 'sliding window', 'fixed window', 'redis', 'middleware', 'distributed'] },
            { text: 'Explain RESTful API design principles. What makes a good API design?', difficulty: 'easy', expectedTopics: ['resources', 'http methods', 'status codes', 'versioning', 'pagination', 'hateoas'] },
            { text: 'How do you handle database migrations in a production environment with zero downtime?', difficulty: 'hard', expectedTopics: ['migration strategy', 'backward compatible', 'blue-green', 'feature flags', 'rollback'] },
        ],
        behavioral: [
            { text: 'Describe a critical production incident you helped resolve. What was your debugging process?', difficulty: 'medium', expectedTopics: ['monitoring', 'logs', 'root cause', 'communication', 'postmortem'] },
            { text: 'How do you approach code reviews? What do you look for?', difficulty: 'easy', expectedTopics: ['readability', 'correctness', 'performance', 'security', 'tests', 'constructive feedback'] },
            { text: 'Tell me about a time you had to learn a new technology quickly for a project. How did you approach it?', difficulty: 'medium', expectedTopics: ['learning strategy', 'documentation', 'prototyping', 'mentorship'] },
        ],
        system_design: [
            { text: 'Design a URL shortening service like bit.ly. Discuss the backend architecture, database schema, and scaling strategy.', difficulty: 'hard', expectedTopics: ['hashing', 'base62', 'database', 'cache', 'analytics', 'scaling', 'redirection'] },
            { text: 'How would you design an authentication and authorization system for a microservices architecture?', difficulty: 'hard', expectedTopics: ['jwt', 'oauth', 'rbac', 'api gateway', 'service mesh', 'token refresh'] },
        ]
    },
    'full stack developer': {
        technical: [
            { text: 'Explain the concept of middleware in Express.js. How does the middleware chain work?', difficulty: 'medium', expectedTopics: ['middleware', 'next', 'request', 'response', 'chain', 'error handling'] },
            { text: 'What are the benefits and drawbacks of using a monorepo vs multiple repositories for a full-stack application?', difficulty: 'medium', expectedTopics: ['monorepo', 'code sharing', 'ci/cd', 'versioning', 'dependencies', 'build times'] },
            { text: 'How does JWT authentication work? Walk me through the complete flow from login to accessing a protected resource.', difficulty: 'medium', expectedTopics: ['jwt', 'token', 'payload', 'signature', 'middleware', 'refresh token', 'storage'] },
            { text: 'Explain the MERN stack architecture. How do the components interact with each other?', difficulty: 'easy', expectedTopics: ['mongodb', 'express', 'react', 'node', 'api', 'spa', 'rest'] },
            { text: 'How would you implement real-time features (like notifications) in a MERN stack application?', difficulty: 'hard', expectedTopics: ['websockets', 'socket.io', 'server-sent events', 'polling', 'pub/sub'] },
        ],
        behavioral: [
            { text: 'Describe a project where you worked on both frontend and backend. How did you manage context switching?', difficulty: 'medium', expectedTopics: ['organization', 'planning', 'api contracts', 'testing', 'prioritization'] },
            { text: 'Tell me about a time when you had to make a tradeoff between code quality and meeting a deadline.', difficulty: 'medium', expectedTopics: ['pragmatism', 'technical debt', 'communication', 'planning', 'follow-up'] },
            { text: 'How do you ensure consistency between frontend and backend when working on a feature?', difficulty: 'easy', expectedTopics: ['api contracts', 'types', 'testing', 'documentation', 'communication'] },
        ],
        system_design: [
            { text: 'Design a social media feed like Twitter/X. Discuss the full stack architecture from database to UI.', difficulty: 'hard', expectedTopics: ['timeline', 'fan-out', 'caching', 'real-time', 'pagination', 'media storage'] },
            { text: 'How would you architect a multi-tenant SaaS application? Discuss database strategy, authentication, and scaling.', difficulty: 'hard', expectedTopics: ['multi-tenancy', 'isolation', 'shared database', 'rbac', 'scaling', 'data migration'] },
        ]
    },
    'data scientist': {
        technical: [
            { text: 'Explain the bias-variance tradeoff in machine learning. How do you address overfitting?', difficulty: 'medium', expectedTopics: ['bias', 'variance', 'overfitting', 'underfitting', 'regularization', 'cross-validation'] },
            { text: 'What is the difference between supervised, unsupervised, and reinforcement learning? Give examples of each.', difficulty: 'easy', expectedTopics: ['classification', 'regression', 'clustering', 'dimensionality reduction', 'reward'] },
            { text: 'How would you handle imbalanced datasets in a classification problem?', difficulty: 'hard', expectedTopics: ['oversampling', 'smote', 'undersampling', 'class weights', 'metrics', 'stratification'] },
            { text: 'Explain how transformers work and why they revolutionized NLP.', difficulty: 'hard', expectedTopics: ['attention', 'self-attention', 'positional encoding', 'encoder', 'decoder', 'bert', 'gpt'] },
        ],
        behavioral: [
            { text: 'Tell me about a data science project where you had to communicate complex findings to non-technical stakeholders.', difficulty: 'medium', expectedTopics: ['visualization', 'storytelling', 'simplification', 'business impact'] },
        ],
        system_design: [
            { text: 'Design a recommendation engine for an e-commerce platform. What algorithms and architecture would you use?', difficulty: 'hard', expectedTopics: ['collaborative filtering', 'content-based', 'hybrid', 'embeddings', 'A/B testing', 'serving'] },
        ]
    },
    'devops engineer': {
        technical: [
            { text: 'Explain the differences between Docker containers and virtual machines. When would you use each?', difficulty: 'medium', expectedTopics: ['containers', 'vms', 'isolation', 'overhead', 'portability', 'orchestration'] },
            { text: 'What is Infrastructure as Code (IaC)? Compare Terraform and Ansible.', difficulty: 'medium', expectedTopics: ['iac', 'terraform', 'ansible', 'declarative', 'imperative', 'state', 'idempotent'] },
            { text: 'How would you set up a CI/CD pipeline for a microservices application?', difficulty: 'hard', expectedTopics: ['pipeline stages', 'testing', 'artifacts', 'deployment strategies', 'monitoring', 'rollback'] },
        ],
        behavioral: [
            { text: 'Describe a time when a deployment went wrong. How did you handle the incident?', difficulty: 'medium', expectedTopics: ['incident response', 'rollback', 'communication', 'postmortem', 'prevention'] },
        ],
        system_design: [
            { text: 'Design a highly available and scalable deployment architecture for a web application serving millions of users.', difficulty: 'hard', expectedTopics: ['load balancing', 'auto scaling', 'cdn', 'database replication', 'caching', 'monitoring'] },
        ]
    }
};

const getQuestionsForRole = (targetRole, options = {}) => {
    const { difficulty, questionCount = 5, categories } = options;
    const normalizedRole = targetRole.toLowerCase();

    // Find the closest matching role
    let roleQuestions = questionBank[normalizedRole];
    if (!roleQuestions) {
        // Try partial match
        const roleKey = Object.keys(questionBank).find(key =>
            normalizedRole.includes(key) || key.includes(normalizedRole)
        );
        roleQuestions = roleKey ? questionBank[roleKey] : questionBank['full stack developer'];
    }

    let allQuestions = [];
    const targetCategories = categories || ['technical', 'behavioral', 'system_design'];

    for (const category of targetCategories) {
        if (roleQuestions[category]) {
            const categoryQuestions = roleQuestions[category].map((q, i) => ({
                questionId: `${category}_${i + 1}_${Date.now()}`,
                ...q,
                category: category
            }));
            allQuestions = allQuestions.concat(categoryQuestions);
        }
    }

    // Filter by difficulty if specified
    if (difficulty) {
        allQuestions = allQuestions.filter(q => q.difficulty === difficulty);
    }

    // Shuffle and limit
    allQuestions = allQuestions.sort(() => Math.random() - 0.5).slice(0, questionCount);

    return allQuestions;
};

module.exports = { questionBank, getQuestionsForRole };
