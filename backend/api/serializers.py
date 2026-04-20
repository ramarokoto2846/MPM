from rest_framework import serializers
from .models import Projet, Tache, Dependance

class TacheSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tache
        fields = '__all__'
        read_only_fields = ['date_debut_plus_tot', 'date_fin_plus_tot', 
                           'date_debut_plus_tard', 'date_fin_plus_tard', 
                           'marge', 'est_critique']

class DependanceSerializer(serializers.ModelSerializer):
    tache_source_nom = serializers.CharField(source='tache_source.nom', read_only=True)
    tache_cible_nom = serializers.CharField(source='tache_cible.nom', read_only=True)
    
    class Meta:
        model = Dependance
        fields = '__all__'

class ProjetSerializer(serializers.ModelSerializer):
    taches = TacheSerializer(many=True, read_only=True)
    dependances = DependanceSerializer(many=True, read_only=True)
    nb_taches = serializers.IntegerField(source='taches.count', read_only=True)
    
    class Meta:
        model = Projet
        fields = '__all__'