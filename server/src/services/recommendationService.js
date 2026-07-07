class RecommendationService {
    build(profile, latestResume) {
        const weakAreas = profile?.weakAreas || [];
        const role = profile?.targetRole || latestResume?.targetRole || 'Software Engineer';

        return weakAreas.slice(0, 4).map((skill, index) => ({
            id: `${skill}-${index}`,
            focusArea: skill,
            type: index % 2 === 0 ? 'leetcode' : 'article',
            title: index % 2 === 0 ? `Practice ${skill} interview problems` : `Read a deep dive on ${skill}`,
            reason: `Recommended because ${skill} is showing up as a recurring gap for ${role}.`,
            url: index % 2 === 0 ? 'https://leetcode.com/problemset/' : 'https://roadmap.sh/'
        }));
    }
}

module.exports = new RecommendationService();
