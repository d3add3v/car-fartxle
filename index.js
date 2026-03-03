
// Car Axle 2.2.1 - Draggable Bookmarklet with Cyan/Black Theme
// Main Application Logic

class CarAxleApp {
    constructor() {
        this.zones = [];
        this.filteredZones = [];
        this.popularityData = {};
        this.currentZone = null;
        this.isDragging = false;
        this.isResizing = false;
        this.dragOffset = { x: 0, y: 0 };
        this.minSize = { width: 400, height: 300 };
        this.initialSize = { width: 0, height: 0 };
        this.initialPos = { x: 0, y: 0 };
        
        // API URLs
        this.zonesURLs = [
            "https://cdn.jsdelivr.net/%67%68/%67%6e%2d%6d%61%74%68/%61%73%73%65%74%73@%6d%61%69%6e/%7a%6f%6e%65%73%2e%6a%73%6f%6e",
            "https://cdn.jsdelivr.net/gh/gn-math/assets@latest/zones.json",
            "https://cdn.jsdelivr.net/gh/gn-math/assets@master/zones.json"
        ];
        this.coverURL = "https://cdn.jsdelivr.net/gh/gn-math/covers@main";
        this.htmlURL = "https://cdn.jsdelivr.net/gh/gn-math/html@main";
        
        this.init();
    }

    init() {
        this.createWindow();
        this.setupEventListeners();
        this.loadZones();
    }

    createWindow() {
        // Create main window structure
        const windowHTML = `
            <div id="carAxleWindow">
                <div class="window-header">
                    <div class="window-title">Car Axle 2.2.1</div>
                    <div class="window-controls">
                        <button class="window-btn minimize" title="Minimize" onclick="app.minimizeWindow()">\u2212</button>
                        <button class="window-btn maximize" title="Maximize" onclick="app.maximizeWindow()">\u25a1</button>
                        <button class="window-btn close" title="Close" onclick="app.closeWindow()">\u00d7</button>
                    </div>
                </div>
                
                <div class="menu-bar">
                    <div class="menu-item" onclick="app.showAllGames()">\ud83c\udfae Games</div>
                    <div class="menu-item" onclick="app.showFeatured()">\u2b50 Featured</div>
                    <div class="menu-item" onclick="app.showPopular()">\ud83d\udd25 Popular</div>
                    <div class="menu-item" onclick="app.showSettings()">\u2699\ufe0f Settings</div>
                </div>
                
                <div class="window-content">
                    <div class="search-section">
                        <div class="search-container">
                            <input type="text" id="searchInput" placeholder="Search games..." oninput="app.handleSearch(this.value)">
                            <select class="filter-select" id="sortSelect" onchange="app.handleSort(this.value)">
                                <option value="name">Sort: Name</option>
                                <option value="id">Sort: Newest</option>
                                <option value="popular">Sort: Popular</option>
                                <option value="trending">Sort: Trending</option>
                            </select>
                        </div>
                        <div class="search-filters">
                            <select class="filter-select" id="tagFilter" onchange="app.handleTagFilter(this.value)">
                                <option value="all">All Tags</option>
                            </select>
                        </div>
                    </div>
                    
                    <div class="games-container">
                        <div id="gamesGrid" class="games-grid">
                            <div class="loading">Loading games...</div>
                        </div>
                    </div>
                </div>
                
                <div class="status-bar">
                    <div class="status-text" id="statusText">Ready</div>
                    <div class="status-indicator">
                        <div class="status-dot"></div>
                        <span style="color: var(--text-dim);">Online</span>
                    </div>
                </div>
            </div>
            
            <div id="gameViewer">
                <div class="game-viewer-header">
                    <div class="game-viewer-title" id="viewerTitle">Game Title</div>
                    <div class="game-viewer-controls">
                        <button class="game-viewer-btn" onclick="app.toggleFullscreen()">\u26f6 Fullscreen</button>
                        <button class="game-viewer-btn" onclick="app.openInNewTab()">\u2197 New Tab</button>
                        <button class="game-viewer-btn" onclick="app.downloadGame()">\u2193 Download</button>
                        <button class="game-viewer-btn" onclick="app.closeGame()">\u2715 Close</button>
                    </div>
                </div>
                <iframe id="gameFrame"></iframe>
            </div>
            
            <div id="contextMenu" class="context-menu">
                <div class="context-menu-item" onclick="app.openGame()">\u25b6 Play Now</div>
                <div class="context-menu-separator"></div>
                <div class="context-menu-item" onclick="app.openInNewTab()">\u2197 Open in New Tab</div>
                <div class="context-menu-item" onclick="app.copyGameLink()">\ud83d\udccb Copy Link</div>
                <div class="context-menu-separator"></div>
                <div class="context-menu-item" onclick="app.showGameInfo()">\u2139 Game Info</div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', windowHTML);
    }

    setupEventListeners() {
        const windowEl = document.getElementById('carAxleWindow');
        const header = windowEl.querySelector('.window-header');
        const gameViewer = document.getElementById('gameViewer');

        // Window dragging
        header.addEventListener('mousedown', (e) => {
            if (e.target.closest('.window-controls')) return;
            this.startDrag(e);
        });

        document.addEventListener('mousemove', (e) => this.handleDrag(e));
        document.addEventListener('mouseup', () => this.stopDrag());

        // Context menu
        document.addEventListener('click', (e) => {
            document.getElementById('contextMenu').style.display = 'none';
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeGame();
            }
            if (e.ctrlKey && e.key === 'f') {
                e.preventDefault();
                document.getElementById('searchInput').focus();
            }
        });

        // Game viewer close on background click
        gameViewer.addEventListener('click', (e) => {
            if (e.target === gameViewer) {
                this.closeGame();
            }
        });
    }

    startDrag(e) {
        const windowEl = document.getElementById('carAxleWindow');
        if (windowEl.classList.contains('maximized')) return;

        this.isDragging = true;
        this.dragOffset = {
            x: e.clientX - windowEl.offsetLeft,
            y: e.clientY - windowEl.offsetTop
        };
        windowEl.style.transition = 'none';
    }

    handleDrag(e) {
        if (!this.isDragging) return;

        const windowEl = document.getElementById('carAxleWindow');
        const newX = e.clientX - this.dragOffset.x;
        const newY = e.clientY - this.dragOffset.y;

        // Boundary constraints
        const maxX = window.innerWidth - 50;
        const maxY = window.innerHeight - 50;

        windowEl.style.left = `${Math.max(0, Math.min(newX, maxX))}px`;
        windowEl.style.top = `${Math.max(0, Math.min(newY, maxY))}px`;
    }

    stopDrag() {
        if (this.isDragging) {
            this.isDragging = false;
            const windowEl = document.getElementById('carAxleWindow');
            windowEl.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        }
    }

    async loadZones() {
        this.updateStatus('Loading games...');
        
        try {
            // Try multiple URLs for redundancy
            for (const url of this.zonesURLs) {
                try {
                    const response = await fetch(url + '?t=' + Date.now());
                    if (response.ok) {
                        this.zones = await response.json();
                        this.filteredZones = [...this.zones];
                        
                        // Mark first item as featured (Discord)
                        if (this.zones.length > 0) {
                            this.zones[0].featured = true;
                        }
                        
                        // Populate tag filter
                        this.populateTagFilter();
                        
                        // Display games
                        this.displayGames(this.filteredZones);
                        this.updateStatus(`Loaded ${this.zones.length} games`);
                        break;
                    }
                } catch (e) {
                    console.log('Failed to load from:', url);
                }
            }

            if (this.zones.length === 0) {
                throw new Error('Failed to load games');
            }
        } catch (error) {
            console.error('Error loading zones:', error);
            document.getElementById('gamesGrid').innerHTML = `
                <div style="text-align: center; color: var(--text-dim); padding: 40px;">
                    <p>Failed to load games. Please refresh the page.</p>
                    <button onclick="app.loadZones()" style="margin-top: 20px; padding: 10px 20px; background: var(--primary); color: var(--black); border: none; border-radius: 6px; cursor: pointer;">
                        Retry
                    </button>
                </div>
            `;
            this.updateStatus('Error loading games');
        }
    }

    populateTagFilter() {
        const tagFilter = document.getElementById('tagFilter');
        const allTags = new Set();
        
        this.zones.forEach(zone => {
            if (zone.special && Array.isArray(zone.special)) {
                zone.special.forEach(tag => allTags.add(tag));
            }
        });

        allTags.forEach(tag => {
            const option = document.createElement('option');
            option.value = tag;
            option.textContent = tag.charAt(0).toUpperCase() + tag.slice(1);
            tagFilter.appendChild(option);
        });
    }

    displayGames(zones) {
        const grid = document.getElementById('gamesGrid');
        grid.innerHTML = '';

        if (zones.length === 0) {
            grid.innerHTML = '<div style="text-align: center; color: var(--text-dim); padding: 40px;">No games found</div>';
            return;
        }

        zones.forEach(zone => {
            const card = document.createElement('div');
            card.className = 'game-card';
            card.dataset.id = zone.id;
            
            const badges = [];
            if (zone.featured) badges.push('<span class="badge badge-featured">\u2b50 Featured</span>');
            
            card.innerHTML = `
                ${badges.join('')}
                <img class="game-image" data-src="${zone.cover.replace('{COVER_URL}', this.coverURL).replace('{HTML_URL}', this.htmlURL)}" alt="${zone.name}">
                <div class="game-info">
                    <div class="game-name">${zone.name}</div>
                </div>
            `;

            card.addEventListener('click', () => this.openZone(zone));
            card.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                this.showContextMenu(e, zone);
            });

            grid.appendChild(card);
        });

        // Lazy load images
        this.lazyLoadImages();
    }

    lazyLoadImages() {
        const images = document.querySelectorAll('.game-image[data-src]');
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    img.src = img.dataset.src;
                    img.removeAttribute('data-src');
                    observer.unobserve(img);
                }
            });
        });

        images.forEach(img => observer.observe(img));
    }

    openZone(zone) {
        this.currentZone = zone;
        
        if (zone.url.startsWith('http')) {
            window.open(zone.url, '_blank');
        } else {
            const url = zone.url.replace('{COVER_URL}', this.coverURL).replace('{HTML_URL}', this.htmlURL);
            
            fetch(url + '?t=' + Date.now())
                .then(response => response.text())
                .then(html => {
                    const gameViewer = document.getElementById('gameViewer');
                    const gameFrame = document.getElementById('gameFrame');
                    const viewerTitle = document.getElementById('viewerTitle');
                    
                    // Write HTML to iframe
                    const doc = gameFrame.contentDocument || gameFrame.contentWindow.document;
                    doc.open();
                    doc.write(html);
                    doc.close();
                    
                    viewerTitle.textContent = zone.name;
                    gameViewer.style.display = 'flex';
                    
                    // Store zone ID for reference
                    gameFrame.dataset.zoneId = zone.id;
                    
                    this.updateStatus(`Playing: ${zone.name}`);
                })
                .catch(error => {
                    console.error('Error loading game:', error);
                    alert('Failed to load game: ' + error.message);
                });
        }
    }

    closeGame() {
        const gameViewer = document.getElementById('gameViewer');
        const gameFrame = document.getElementById('gameFrame');
        
        gameViewer.style.display = 'none';
        gameFrame.src = 'about:blank';
        this.currentZone = null;
        
        this.updateStatus('Ready');
    }

    showContextMenu(e, zone) {
        this.currentZone = zone;
        const menu = document.getElementById('contextMenu');
        
        menu.style.display = 'block';
        menu.style.left = e.pageX + 'px';
        menu.style.top = e.pageY + 'px';
        
        // Adjust if menu goes off screen
        const rect = menu.getBoundingClientRect();
        if (rect.right > window.innerWidth) {
            menu.style.left = (e.pageX - rect.width) + 'px';
        }
        if (rect.bottom > window.innerHeight) {
            menu.style.top = (e.pageY - rect.height) + 'px';
        }
    }

    openGame() {
        if (this.currentZone) {
            this.openZone(this.currentZone);
        }
        document.getElementById('contextMenu').style.display = 'none';
    }

    openInNewTab() {
        if (this.currentZone) {
            if (this.currentZone.url.startsWith('http')) {
                window.open(this.currentZone.url, '_blank');
            } else {
                const url = this.currentZone.url.replace('{COVER_URL}', this.coverURL).replace('{HTML_URL}', this.htmlURL);
                fetch(url + '?t=' + Date.now())
                    .then(response => response.text())
                    .then(html => {
                        const newWindow = window.open('about:blank', '_blank');
                        newWindow.document.write(html);
                        newWindow.document.close();
                    });
            }
        }
        document.getElementById('contextMenu').style.display = 'none';
    }

    copyGameLink() {
        if (this.currentZone) {
            const link = window.location.href.split('?')[0] + '?id=' + this.currentZone.id;
            navigator.clipboard.writeText(link);
            this.updateStatus('Link copied to clipboard');
        }
        document.getElementById('contextMenu').style.display = 'none';
    }

    showGameInfo() {
        if (this.currentZone) {
            const info = `
                <div style="padding: 20px; color: var(--text-light);">
                    <h3 style="color: var(--primary); margin-bottom: 15px;">${this.currentZone.name}</h3>
                    <p><strong>ID:</strong> ${this.currentZone.id}</p>
                    <p><strong>Author:</strong> ${this.currentZone.author || 'Unknown'}</p>
                    ${this.currentZone.special ? `<p><strong>Tags:</strong> ${this.currentZone.special.join(', ')}</p>` : ''}
                    ${this.currentZone.featured ? '<p><span class="badge badge-featured">\u2b50 Featured</span></p>' : ''}
                </div>
            `;
            alert(info.replace(/<[^>]*>/g, '\
').replace(/\
\
+/g, '\
'));
        }
        document.getElementById('contextMenu').style.display = 'none';
    }

    toggleFullscreen() {
        const gameFrame = document.getElementById('gameFrame');
        if (gameFrame.requestFullscreen) {
            gameFrame.requestFullscreen();
        } else if (gameFrame.webkitRequestFullscreen) {
            gameFrame.webkitRequestFullscreen();
        } else if (gameFrame.msRequestFullscreen) {
            gameFrame.msRequestFullscreen();
        }
    }

    downloadGame() {
        if (this.currentZone) {
            const url = this.currentZone.url.replace('{HTML_URL}', this.htmlURL);
            fetch(url + '?t=' + Date.now())
                .then(response => response.text())
                .then(text => {
                    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
                    const link = document.createElement('a');
                    link.href = URL.createObjectURL(blob);
                    link.download = this.currentZone.name + '.html';
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    URL.revokeObjectURL(link.href);
                    this.updateStatus('Downloaded: ' + this.currentZone.name);
                });
        }
    }

    handleSearch(query) {
        query = query.toLowerCase();
        this.filteredZones = this.zones.filter(zone => 
            zone.name.toLowerCase().includes(query)
        );
        this.applyFilters();
    }

    handleSort(sortBy) {
        let sortedZones = [...this.filteredZones];
        
        switch (sortBy) {
            case 'name':
                sortedZones.sort((a, b) => a.name.localeCompare(b.name));
                break;
            case 'id':
                sortedZones.sort((a, b) => b.id - a.id);
                break;
            case 'popular':
                // Placeholder for popularity sorting
                sortedZones.sort((a, b) => b.id - a.id);
                break;
            case 'trending':
                // Placeholder for trending sorting
                sortedZones.sort((a, b) => b.id - a.id);
                break;
        }
        
        this.displayGames(sortedZones);
    }

    handleTagFilter(tag) {
        if (tag === 'all') {
            this.filteredZones = [...this.zones];
        } else {
            this.filteredZones = this.zones.filter(zone => 
                zone.special && zone.special.includes(tag)
            );
        }
        
        const query = document.getElementById('searchInput').value.toLowerCase();
        if (query) {
            this.filteredZones = this.filteredZones.filter(zone => 
                zone.name.toLowerCase().includes(query)
            );
        }
        
        this.applyFilters();
    }

    applyFilters() {
        const sortBy = document.getElementById('sortSelect').value;
        this.handleSort(sortBy);
    }

    showAllGames() {
        document.getElementById('searchInput').value = '';
        document.getElementById('tagFilter').value = 'all';
        this.filteredZones = [...this.zones];
        this.displayGames(this.filteredZones);
    }

    showFeatured() {
        const featured = this.zones.filter(zone => zone.featured);
        this.displayGames(featured);
    }

    showPopular() {
        // Show top 20 by ID as placeholder for popularity
        const popular = [...this.zones].sort((a, b) => b.id - a.id).slice(0, 20);
        this.displayGames(popular);
    }

    showSettings() {
        alert('Settings panel coming soon!\
\
Current features:\
\u2022 Draggable window\
\u2022 Game library\
\u2022 Search & filters\
\u2022 Fullscreen mode\
\u2022 Download games\
\u2022 Keyboard shortcuts (Ctrl+F, Esc)');
    }

    minimizeWindow() {
        const windowEl = document.getElementById('carAxleWindow');
        windowEl.classList.toggle('minimized');
    }

    maximizeWindow() {
        const windowEl = document.getElementById('carAxleWindow');
        windowEl.classList.toggle('maximized');
    }

    closeWindow() {
        const windowEl = document.getElementById('carAxleWindow');
        const gameViewer = document.getElementById('gameViewer');
        const contextMenu = document.getElementById('contextMenu');
        
        windowEl.remove();
        gameViewer.remove();
        contextMenu.remove();
        
        // Clean up
        this.zones = [];
        this.filteredZones = [];
        this.currentZone = null;
    }

    updateStatus(text) {
        document.getElementById('statusText').textContent = text;
    }
}

// Initialize app when DOM is ready
let app;
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        app = new CarAxleApp();
    });
} else {
    app = new CarAxleApp();
}

// Make app globally accessible
window.app = app;
