from django.contrib import admin
from .models import Projet, Tache, Dependance

@admin.register(Projet)
class ProjetAdmin(admin.ModelAdmin):
    list_display = ['nom', 'date_creation', 'statut', 'duree_totale']
    search_fields = ['nom']

@admin.register(Tache)
class TacheAdmin(admin.ModelAdmin):
    list_display = ['nom', 'projet', 'duree', 'est_critique', 'marge']
    list_filter = ['projet', 'est_critique']

@admin.register(Dependance)
class DependanceAdmin(admin.ModelAdmin):
    list_display = ['projet', 'tache_source', 'tache_cible', 'type_lien']
    list_filter = ['projet', 'type_lien']