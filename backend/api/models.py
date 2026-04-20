from django.db import models

class Projet(models.Model):
    STATUT_CHOICES = [
        ('en_cours', 'En cours'),
        ('termine', 'Terminé'),
        ('en_retard', 'En retard'),
    ]
    
    nom = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True, null=True)
    date_creation = models.DateTimeField(auto_now_add=True)
    statut = models.CharField(max_length=20, choices=STATUT_CHOICES, default='en_cours')
    
    duree_totale = models.IntegerField(null=True, blank=True)
    chemin_critique = models.TextField(blank=True, null=True)
    
    def __str__(self):
        return self.nom
    
    @property
    def nb_taches(self):
        return self.taches.count()


class Tache(models.Model):
    nom = models.CharField(max_length=50)
    duree = models.IntegerField()
    projet = models.ForeignKey(Projet, on_delete=models.CASCADE, related_name='taches')
    
    date_debut_plus_tot = models.IntegerField(null=True, blank=True)
    date_fin_plus_tot = models.IntegerField(null=True, blank=True)
    date_debut_plus_tard = models.IntegerField(null=True, blank=True)
    date_fin_plus_tard = models.IntegerField(null=True, blank=True)
    marge = models.IntegerField(null=True, blank=True)
    est_critique = models.BooleanField(default=False)
    
    class Meta:
        unique_together = ['nom', 'projet']
    
    def __str__(self):
        return f"{self.nom} ({self.projet.nom})"


class Dependance(models.Model):
    TYPE_CHOICES = [
        ('fin_debut', 'Fin → Début'),
        ('debut_debut', 'Début → Début'),
        ('fin_fin', 'Fin → Fin'),
        ('debut_fin', 'Début → Fin'),
    ]
    
    projet = models.ForeignKey(Projet, on_delete=models.CASCADE, related_name='dependances')
    tache_source = models.ForeignKey(Tache, on_delete=models.CASCADE, related_name='dependances_source')
    tache_cible = models.ForeignKey(Tache, on_delete=models.CASCADE, related_name='dependances_cible')
    type_lien = models.CharField(max_length=20, choices=TYPE_CHOICES, default='fin_debut')
    decalage = models.IntegerField(default=0)
    
    class Meta:
        unique_together = ['projet', 'tache_source', 'tache_cible']
    
    def __str__(self):
        return f"{self.tache_source.nom} → {self.tache_cible.nom}"