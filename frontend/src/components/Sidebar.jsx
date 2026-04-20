import { useState } from 'react';
import { createProjet } from '../services/api';
import { FaPlus, FaFolderOpen } from 'react-icons/fa';
import Swal from 'sweetalert2';

const Sidebar = ({ projets, projetActif, onProjetChange, onProjetCree }) => {
    const [showForm, setShowForm] = useState(false);
    const [nouveauProjet, setNouveauProjet] = useState({ nom: '', description: '' });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!nouveauProjet.nom.trim()) {
            Swal.fire('Erreur', 'Le nom du projet est requis', 'error');
            return;
        }
        
        setLoading(true);
        try {
            await createProjet(nouveauProjet);
            Swal.fire('Succès', 'Projet créé avec succès', 'success');
            setNouveauProjet({ nom: '', description: '' });
            setShowForm(false);
            if (onProjetCree) onProjetCree();
        } catch (error) {
            Swal.fire('Erreur', error.response?.data?.nom?.[0] || 'Erreur lors de la création', 'error');
        }
        setLoading(false);
    };

    return (
        <div className="w-80 bg-white border-r border-gray-200 h-full overflow-y-auto">
            <div className="p-4 border-b border-gray-200">
                <button 
                    className="w-full btn-success flex items-center justify-center gap-2"
                    onClick={() => setShowForm(!showForm)}
                >
                    <FaPlus /> Nouveau Projet
                </button>
            </div>

            {showForm && (
                <div className="p-4 border-b border-gray-200 bg-gray-50">
                    <h3 className="font-semibold mb-3">Créer un projet</h3>
                    <form onSubmit={handleSubmit}>
                        <div className="mb-3">
                            <label className="block text-sm font-medium mb-1">Nom du projet *</label>
                            <input
                                type="text"
                                className="input-field"
                                value={nouveauProjet.nom}
                                onChange={(e) => setNouveauProjet({...nouveauProjet, nom: e.target.value})}
                                required
                            />
                        </div>
                        <div className="mb-3">
                            <label className="block text-sm font-medium mb-1">Description</label>
                            <textarea
                                className="input-field"
                                rows="2"
                                value={nouveauProjet.description}
                                onChange={(e) => setNouveauProjet({...nouveauProjet, description: e.target.value})}
                            />
                        </div>
                        <div className="flex gap-2">
                            <button type="submit" className="btn-primary flex-1" disabled={loading}>
                                {loading ? 'Création...' : 'Créer'}
                            </button>
                            <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>
                                Annuler
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <FaFolderOpen /> Mes Projets ({projets.length})
                </h3>
                {projets.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">Aucun projet</p>
                ) : (
                    <div className="space-y-2">
                        {projets.map(projet => (
                            <div
                                key={projet.id}
                                onClick={() => onProjetChange(projet)}
                                className={`p-3 rounded-lg cursor-pointer transition-all duration-200 ${
                                    projetActif?.id === projet.id 
                                        ? 'bg-blue-600 text-white shadow-md' 
                                        : 'bg-gray-50 hover:bg-gray-100'
                                }`}
                            >
                                <div className="font-medium">{projet.nom}</div>
                                <div className={`text-sm ${projetActif?.id === projet.id ? 'text-blue-100' : 'text-gray-500'}`}>
                                    {projet.nb_taches || 0} tâches
                                    {projet.duree_totale && ` • ${projet.duree_totale} jours`}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Sidebar;
