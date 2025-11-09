import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from './Services/data.service';
import { Character, FavoriteCharacter } from './interfaces/data.interfaces';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
<div class="container">
  <h1>Rick and Morty - GraphQL con Angular </h1>

  <!-- Tabs de navegación -->
  <div class="tabs">
    <button 
      [class.active]="activeTab() === 'all'" 
      (click)="setActiveTab('all')"
      class="tab-button">
      Todos los Personajes
    </button>
    <button 
      [class.active]="activeTab() === 'favorites'" 
      (click)="setActiveTab('favorites')"
      class="tab-button">
      Favoritos ({{ favorites().length }})
    </button>
  </div>

  <!-- Contenido de Todos los Personajes -->
  @if (activeTab() === 'all') {
    <div class="tab-content">
      <!-- Barra de búsqueda -->
      <div class="search-container">
        <input 
          type="text" 
          [ngModel]="searchTerm()" 
          (ngModelChange)="searchTerm.set($event)"
          placeholder="Buscar personajes..."
          (keyup.enter)="searchCharacters()"
          class="search-input">
        <button (click)="searchCharacters()" class="search-button">Buscar</button>
        <button (click)="loadCharacters()" class="clear-button">Limpiar</button>
      </div>

      <!-- Loading -->
      @if (loading()) {
        <div class="loading">
          Cargando personajes...
        </div>
      }

      <!-- Error -->
      @if (error()) {
        <div class="error">
          {{ error() }}
        </div>
      }

      <!-- Lista de personajes -->
      @if (!loading()) {
        <div class="characters-grid">
          @for (character of characters(); track character.id) {
            <div class="character-card">
              <img [src]="character.image" [alt]="character.name" class="character-image">
              <div class="character-info">
                <h3>{{ character.name }}</h3>
                <p><strong>Estado:</strong> 
                  <span [class]="character.status.toLowerCase()">{{ character.status }}</span>
                </p>
                <p><strong>Especie:</strong> {{ character.species }}</p>
                <p><strong>Género:</strong> {{ character.gender }}</p>
                <p><strong>Origen:</strong> {{ character.origin.name }}</p>
                
                <!-- Botón de favoritos -->
                @if (character.isFavorite) {
                  <button 
                    (click)="removeFromFavorites(character.id)"
                    class="favorite-btn remove">
                    Quitar de Favoritos
                  </button>
                } @else {
                  <button 
                    (click)="addToFavorites(character)"
                    class="favorite-btn add">
                    Agregar a Favoritos
                  </button>
                }
              </div>
            </div>
          }
        </div>
      }

      <!-- Paginación -->
      @if (characters().length > 0 && !loading()) {
        <div class="pagination">
          <button 
            (click)="previousPage()" 
            [disabled]="currentPage() === 1"
            class="pagination-button">
            Anterior
          </button>
          <span class="page-info">
            Página {{ currentPage() }} de {{ totalPages() }}
          </span>
          <button 
            (click)="nextPage()" 
            [disabled]="currentPage() === totalPages()"
            class="pagination-button">
            Siguiente
          </button>
        </div>
      }

      <!-- Mensaje cuando no hay resultados -->
      @if (characters().length === 0 && !loading() && !error()) {
        <div class="no-results">
          No se encontraron personajes.
        </div>
      }
    </div>
  }

  <!-- Contenido de Favoritos -->
  @if (activeTab() === 'favorites') {
    <div class="tab-content">
      <div class="favorites-header">
        <h2>Mis Personajes Favoritos</h2>
        @if (favorites().length > 0) {
          <button (click)="clearAllFavorites()" class="clear-all-btn">
             Limpiar Todos
          </button>
        }
      </div>

      @if (favorites().length === 0) {
        <div class="no-favorites">
          <p>No tienes personajes favoritos aún.</p>
          <p>¡Agrega algunos desde la pestaña "Todos los Personajes"!</p>
        </div>
      } @else {
        <div class="favorites-grid">
          @for (favorite of favorites(); track favorite.characterId) {
            <div class="favorite-card">
              <img [src]="favorite.image" [alt]="favorite.name" class="favorite-image">
              <div class="favorite-info">
                <h4>{{ favorite.name }}</h4>
                <p>Agregado: {{ favorite.addedAt | date:'medium' }}</p>
                <button 
                  (click)="removeFromFavorites(favorite.characterId)"
                  class="remove-favorite-btn">
                  Remover
                </button>
              </div>
            </div>
          }
        </div>
      }
    </div>
  }
</div>
  `,
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  private characterService = inject(DataService);

  // Signals para estado reactivo
  characters = signal<Character[]>([]);
  favorites = signal<FavoriteCharacter[]>([]);
  currentPage = signal(1);
  totalPages = signal(0);
  searchTerm = signal('');
  loading = signal(false);
  error = signal<string | null>(null);
  activeTab = signal('all');

  constructor() {
    this.loadCharacters();
    this.loadFavorites();
  }

  // QUERY: Cargar personajes
  loadCharacters(page: number = 1) {
    this.loading.set(true);
    this.error.set(null);

    this.characterService.getCharacters(page).subscribe({
      next: (response) => {
        const charactersWithFavorites = response.characters.results.map(character => ({
          ...character,
          isFavorite: this.characterService.isFavorite(character.id)
        }));

        this.characters.set(charactersWithFavorites);
        this.totalPages.set(response.characters.info.pages);
        this.currentPage.set(page);
        this.loading.set(false);
      },
      error: (error) => {
        this.error.set('Error al cargar los personajes');
        this.loading.set(false);
        console.error('Error:', error);
      }
    });
  }

  // QUERY: Buscar personajes
  searchCharacters() {
    const term = this.searchTerm();
    if (!term.trim()) {
      this.loadCharacters();
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    this.characterService.searchCharacters(term).subscribe({
      next: (response) => {
        const charactersWithFavorites = response.characters.results.map(character => ({
          ...character,
          isFavorite: this.characterService.isFavorite(character.id)
        }));

        this.characters.set(charactersWithFavorites);
        this.totalPages.set(response.characters.info.pages);
        this.currentPage.set(1);
        this.loading.set(false);
      },
      error: (error) => {
        this.error.set('Error en la búsqueda');
        this.loading.set(false);
        console.error('Error:', error);
      }
    });
  }

  // MUTATION: Agregar a favoritos
  addToFavorites(character: Character) {
    this.characterService.addToFavorites(character);
    this.updateCharacterFavoriteStatus(character.id, true);
    this.loadFavorites();
  }

  // MUTATION: Remover de favoritos
  removeFromFavorites(characterId: string) {
    this.characterService.removeFromFavorites(characterId);
    this.updateCharacterFavoriteStatus(characterId, false);
    this.loadFavorites();
  }

  // MUTATION: Limpiar todos los favoritos
  clearAllFavorites() {
    this.characterService.clearAllFavorites();
    this.loadFavorites();
    this.characters.update(chars => 
      chars.map(c => ({ ...c, isFavorite: false }))
    );
  }

  // QUERY: Cargar favoritos
  loadFavorites() {
    this.favorites.set(this.characterService.getFavorites());
  }

  // Helper para actualizar estado de favorito
  private updateCharacterFavoriteStatus(characterId: string, isFavorite: boolean) {
    this.characters.update(chars => 
      chars.map(c => 
        c.id === characterId ? { ...c, isFavorite } : c
      )
    );
  }

  // Navegación
  nextPage() {
    if (this.currentPage() < this.totalPages()) {
      this.loadCharacters(this.currentPage() + 1);
    }
  }

  previousPage() {
    if (this.currentPage() > 1) {
      this.loadCharacters(this.currentPage() - 1);
    }
  }

  // Cambiar pestañas
  setActiveTab(tab: 'all' | 'favorites') {
    this.activeTab.set(tab);
    if (tab === 'favorites') {
      this.loadFavorites();
    }
  }
}
