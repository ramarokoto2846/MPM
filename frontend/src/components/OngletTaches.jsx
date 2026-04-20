import { useState, useEffect, useCallback } from 'react';
import { getTaches, createTache, deleteTache, calculerMPM } from '../services/api';
import { FaPlus, FaTrash, FaCalculator } from 'react-icons/fa';
import Swal from 'sweetalert2';

const OngletTaches = ({ projet, onTacheModifiee }) => {
    const [taches, setTaches] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [nouvelleTache, setNouvelleTache] = useState({ nom: '', duree: '' });
    const [loading, setLoading] = useState(false);
    const [calculEnCours, setCalculEnCours] = useState(false);

    const chargerTaches = useCallback(async () => {
        if (!projet?.id) return;
        setLoading(true);
        try {
            const response = await getTaches(projet.id);
            setTaches(response.data);
        } catch (error) {
            console.error('Erreur chargement tâches:', error);
        }
        setLoading(false);
    }, [projet?.id]);

    useEffect(() => {
        chargerTaches();
    }, [chargerTaches]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!nouvelleTache.nom.trim()) {
            Swal.fire('Erreur', 'Le nom de la tâche est requis', 'error');
            return;
        }
        if (!nouvelleTache.duree || parseInt(nouvelleTache.duree) <= 0) {
            Swal.fire('Erreur', 'La durée doit être un nombre positif', 'error');
            return;
        }
        
        setLoading(true);
        try {
            await createTache(projet.id, {
                nom: nouvelleTache.nom.trim().toUpperCase(),
                duree: parseInt(nouvelleTache.duree)
            });
            Swal.fire('Succès', 'Tâche ajoutée avec succès', 'success');
            setNouvelleTache({ nom: '', duree: '' });
            setShowForm(false);
            await chargerTaches();
            if (onTacheModifiee) onTacheModifiee();
        } catch (error) {
            console.error('Erreur détaillée:', error.response?.data);
            Swal.fire('Erreur', error.response?.data?.nom?.[0] || error.response?.data?.error || 'Erreur lors de la création', 'error');
        }
        setLoading(false);
    };

    const handleSupprimer = async (tacheId, tacheNom) => {
        const result = await Swal.fire({
            title: 'Confirmation',
            text: `Supprimer la tâche "${tacheNom}" ?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            confirmButtonText: 'Oui, supprimer'
        });
        
        if (result.isConfirmed) {
            setLoading(true);
            try {
                await deleteTache(tacheId);
                Swal.fire('Supprimé', 'Tâche supprimée avec succès', 'success');
                await chargerTaches();
                if (onTacheModifiee) onTacheModifiee();
            } catch (error) {
                Swal.fire('Erreur', 'Erreur lors de la suppression', 'error');
            }
            setLoading(false);
        }
    };

    const handleCalculer = async () => {
        setCalculEnCours(true);
        try {
            const response = await calculerMPM(projet.id);
            Swal.fire({
                title: '✅ Ordonnancement calculé',
                html: `Durée totale: <strong>${response.data.resultats.duree_totale} jours</strong><br/>
                       Chemin critique: <strong>${response.data.resultats.chemin_critique.join(' → ')}</strong>`,
                icon: 'success'
            });
            await chargerTaches();
            if (onTacheModifiee) onTacheModifiee();
        } catch (error) {
            Swal.fire('Erreur', error.response?.data?.error || 'Vérifiez que vous avez des tâches et des dépendances', 'error');
        }
        setCalculEnCours(false);
    };

    return (
        <div className="space-y-4">
            <div className="card">
                <div className="flex justify-between items-center flex-wrap gap-3">
                    <h3 className="text-xl font-bold">Tâches du projet: {projet?.nom}</h3>
                    <div className="flex gap-2">
                        <button 
                            className="btn-primary flex items-center gap-2"
                            onClick={handleCalculer}
                            disabled={calculEnCours || taches.length === 0}
                        >
                            <FaCalculator /> {calculEnCours ? 'Calcul...' : 'Calculer MPM'}
                        </button>
                        <button className="btn-success flex items-center gap-2" onClick={() => setShowForm(!showForm)}>
                            <FaPlus /> Ajouter
                        </button>
                    </div>
                </div>
            </div>

            {showForm && (
                <div className="card bg-gray-50">
                    <h4 className="font-semibold mb-3">Nouvelle tâche</h4>
                    <form onSubmit={handleSubmit}>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">Nom de la tâche *</label>
                                <input
                                    type="text"
                                    className="input-field"
                                    value={nouvelleTache.nom}
                                    onChange={(e) => setNouvelleTache({...nouvelleTache, nom: e.target.value})}
                                    placeholder="Ex: A, B, C..."
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Durée (jours) *</label>
                                <input
                                    type="number"
                                    className="input-field"
                                    value={nouvelleTache.duree}
                                    onChange={(e) => setNouvelleTache({...nouvelleTache, duree: e.target.value})}
                                    required
                                    min="1"
                                />
                            </div>
                        </div>
                        <div className="flex gap-2 mt-4">
                            <button type="submit" className="btn-primary" disabled={loading}>
                                {loading ? 'Création...' : 'Créer'}
                            </button>
                            <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>
                                Annuler
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {taches.length === 0 ? (
                <div className="card text-center text-gray-500">
                    <p>Aucune tâche. Cliquez sur "Ajouter" pour commencer.</p>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full bg-white rounded-xl shadow-md">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left">Nom</th>
                                <th className="px-4 py-3 text-left">Durée</th>
                                <th className="px-4 py-3 text-left">Début tôt</th>
                                <th className="px-4 py-3 text-left">Fin tôt</th>
                                <th className="px-4 py-3 text-left">Début tard</th>
                                <th className="px-4 py-3 text-left">Fin tard</th>
                                <th className="px-4 py-3 text-left">Marge</th>
                                <th className="px-4 py-3 text-left">Critique</th>
                                <th className="px-4 py-3 text-left">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {taches.map(tache => (
                                <tr key={tache.id} className={tache.est_critique ? 'bg-orange-50' : 'border-b'}>
                                    <td className="px-4 py-3 font-medium">{tache.nom}</td>
                                    <td className="px-4 py-3">{tache.duree} j</td>
                                    <td className="px-4 py-3">{tache.date_debut_plus_tot ?? '—'}</td>
                                    <td className="px-4 py-3">{tache.date_fin_plus_tot ?? '—'}</td>
                                    <td className="px-4 py-3">{tache.date_debut_plus_tard ?? '—'}</td>
                                    <td className="px-4 py-3">{tache.date_fin_plus_tard ?? '—'}</td>
                                    <td className="px-4 py-3">{tache.marge ?? '—'}</td>
                                    <td className="px-4 py-3">{tache.est_critique ? '✅' : '—'}</td>
                                    <td className="px-4 py-3">
                                        <button 
                                            className="text-red-600 hover:text-red-800"
                                            onClick={() => handleSupprimer(tache.id, tache.nom)}
                                        >
                                            <FaTrash />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default OngletTaches;
