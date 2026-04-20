import axios from 'axios';

const API = axios.create({
    baseURL: 'http://localhost:8000/api/',
    headers: {
        'Content-Type': 'application/json',
    }
});

// Projets
export const getProjets = () => API.get('/projets/');
export const getProjet = (id) => API.get(`/projets/${id}/`);
export const createProjet = (data) => API.post('/projets/creer/', data);
export const updateProjet = (id, data) => API.put(`/projets/${id}/modifier/`, data);
export const deleteProjet = (id) => API.delete(`/projets/${id}/supprimer/`);
export const calculerMPM = (id) => API.post(`/projets/${id}/calculer/`);

// Tâches
export const getTaches = (projetId) => API.get(`/projets/${projetId}/taches/`);
export const createTache = (projetId, data) => API.post(`/projets/${projetId}/taches/ajouter/`, data);
export const updateTache = (id, data) => API.put(`/taches/${id}/modifier/`, data);
export const deleteTache = (id) => API.delete(`/taches/${id}/supprimer/`);

// Dépendances
export const getDependances = (projetId) => API.get(`/projets/${projetId}/dependances/`);
export const createDependance = (projetId, data) => API.post(`/projets/${projetId}/dependances/ajouter/`, data);
export const deleteDependance = (id) => API.delete(`/dependances/${id}/supprimer/`);

export default API;
