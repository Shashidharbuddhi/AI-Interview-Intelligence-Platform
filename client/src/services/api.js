import axios from 'axios';

const api = axios.create({
    baseURL: '/api',
    headers: { 'Content-Type': 'application/json' }
});

const aiApi = axios.create({
    baseURL: '/ai',
    headers: { 'Content-Type': 'application/json' }
});

const attachToken = (config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
};

api.interceptors.request.use(attachToken);
aiApi.interceptors.request.use(attachToken);

const handleAuthError = (error) => {
    if (error.response?.status === 401) {
        const refreshToken = localStorage.getItem('refreshToken');
        if (refreshToken && !error.config?._retry) {
            error.config._retry = true;
            return authService.refresh({ refreshToken }).then((res) => {
                localStorage.setItem('token', res.data.token);
                localStorage.setItem('refreshToken', res.data.refreshToken);
                localStorage.setItem('user', JSON.stringify(res.data.user));
                error.config.headers.Authorization = `Bearer ${res.data.token}`;
                return api.request(error.config);
            }).catch(() => {
                localStorage.removeItem('token');
                localStorage.removeItem('refreshToken');
                localStorage.removeItem('user');
                window.location.href = '/login';
                return Promise.reject(error);
            });
        }
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        window.location.href = '/login';
    }
    return Promise.reject(error);
};

api.interceptors.response.use((response) => response, handleAuthError);
aiApi.interceptors.response.use((response) => response, handleAuthError);

export const authService = {
    register: (data) => api.post('/auth/register', data),
    login: (data) => api.post('/auth/login', data),
    refresh: (data) => api.post('/auth/refresh', data),
    logout: () => api.post('/auth/logout'),
    getMe: () => api.get('/auth/me')
};

export const resumeService = {
    upload: (data) => api.post('/resume/upload', data, {
        headers: data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : undefined
    }),
    getHistory: () => api.get('/resume/history'),
    getById: (id) => api.get(`/resume/${id}`),
    getSkillGap: (id) => api.get(`/resume/${id}/skill-gap`),
    matchJobDescription: (data) => api.post('/resume/match', data, {
        headers: data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : undefined
    })
};

export const interviewService = {
    start: (data) => api.post('/interview/start', data),
    getSession: (id) => api.get(`/interview/${id}`),
    submitAnswer: (id, data) => api.post(`/interview/${id}/answer`, data),
    complete: (id) => api.post(`/interview/${id}/complete`),
    getHistory: () => api.get('/interview/history')
};

export const analyticsService = {
    getDashboard: () => api.get('/analytics/dashboard'),
    getTrends: () => api.get('/analytics/trends'),
    getSkills: () => api.get('/analytics/skills')
};

export const roadmapService = {
    generate: (data) => api.post('/roadmap/generate', data),
    getActive: () => api.get('/roadmap/active'),
    updateModule: (roadmapId, moduleId, data) => api.patch(`/roadmap/${roadmapId}/modules/${moduleId}`, data)
};

export const profileService = {
    getMe: () => api.get('/profile/me'),
    getHistory: (params) => api.get('/profile/history', { params })
};

export const coachService = {
    advise: (data) => aiApi.post('/coach/advise', data)
};

export const aiResumeService = {
    analyze: (data) => aiApi.post('/analyze-resume', data)
};

export const aiInterviewService = {
    generateFeedback: (data) => aiApi.post('/generate-feedback', data)
};

export { api, aiApi };
