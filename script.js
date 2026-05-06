document.addEventListener('DOMContentLoaded', () => {
    const searchForm = document.getElementById('search-form');
    const searchInput = document.getElementById('search-input');
    const pillTabs = document.querySelectorAll('.pill-tab');
    const resultsGrid = document.getElementById('results-grid');
    const loadingIndicator = document.getElementById('loading');
    const errorMessage = document.getElementById('error-message');
    
    let searchType = 'movie'; // Default search type
    const TMDB_API_KEY = '3fd2be6f0c70a2a598f084ddfb75487c'; // Standard free TMDB key
    const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/w500';

    // Tab Switching Logic
    pillTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            pillTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            searchType = tab.dataset.type;
            
            // Update placeholder
            searchInput.placeholder = searchType === 'movie' ? '映画のタイトルを入力...' : 'アニメのタイトルを入力...';
            
            // Clear results
            resultsGrid.innerHTML = '';
            hideError();
        });
    });

    // Search Form Submit Logic
    searchForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const query = searchInput.value.trim();
        
        if (!query) return;

        showLoading();
        hideError();
        resultsGrid.innerHTML = '';

        try {
            await fetchTMDB(query, searchType);
        } catch (error) {
            showError('検索中にエラーが発生しました。もう一度お試しください。');
            console.error('Search error:', error);
        } finally {
            hideLoading();
        }
    });

    // Fetch from TMDB API
    async function fetchTMDB(query, type) {
        const encodedQuery = encodeURIComponent(query);
        // TMDB endpoint: /search/movie for movies, /search/tv for anime/tv shows
        const endpoint = type === 'movie' ? 'movie' : 'tv';
        const url = `https://api.themoviedb.org/3/search/${endpoint}?api_key=${TMDB_API_KEY}&language=ja-JP&query=${encodedQuery}&page=1`;
        
        const response = await fetch(url);
        if (!response.ok) throw new Error('Network response was not ok');
        
        const data = await response.json();
        const results = data.results;
        
        // アニメ検索時の追加フィルタリング: 日本のアニメに限定する処理 (オリジナルの言語がjaのもの)
        let filteredResults = results;
        if (type === 'anime') {
            filteredResults = results.filter(item => item.original_language === 'ja' || item.origin_country?.includes('JP'));
        }

        if (filteredResults.length === 0) {
            const typeName = type === 'movie' ? '映画' : 'アニメ';
            showError(`お探しの${typeName}が見つかりませんでした。別のキーワードでお試しください。`);
            return;
        }

        renderResults(filteredResults, type);
    }

    // Render Results
    function renderResults(items, type) {
        const html = items.map(item => {
            const imageUrl = item.poster_path ? `${TMDB_IMAGE_BASE}${item.poster_path}` : null;
            const title = item.title || item.name;
            const releaseDate = item.release_date || item.first_air_date;
            const releaseYear = releaseDate ? new Date(releaseDate).getFullYear() + '年' : '公開年不明';
            const description = item.overview || 'あらすじはまだ登録されていません。';
            const tagText = type === 'movie' ? '映画' : 'アニメ';
            const tagClass = type === 'movie' ? 'badge-tag-purple' : 'badge-tag-coral';

            return createCardHTML(
                imageUrl,
                title,
                releaseYear,
                description,
                tagText,
                tagClass
            );
        }).join('');

        resultsGrid.innerHTML = html;
    }

    // Generic Card Generator
    function createCardHTML(imageUrl, title, year, description, tagText, tagClass) {
        const imageElement = imageUrl 
            ? `<img src="${imageUrl}" alt="${title}" class="card-image" loading="lazy">`
            : `<div class="no-image">画像なし</div>`;

        return `
            <article class="card-base">
                <div class="card-image-wrapper">
                    ${imageElement}
                </div>
                <div class="card-content">
                    <h3 class="card-title">${escapeHTML(title)}</h3>
                    <div class="card-meta">${year}</div>
                    <p class="card-description">${escapeHTML(description)}</p>
                    <div class="card-tags">
                        <span class="${tagClass}">${escapeHTML(tagText)}</span>
                    </div>
                </div>
            </article>
        `;
    }

    // Utility Functions
    function showLoading() {
        loadingIndicator.classList.remove('hidden');
    }

    function hideLoading() {
        loadingIndicator.classList.add('hidden');
    }

    function showError(msg) {
        errorMessage.textContent = msg;
        errorMessage.classList.remove('hidden');
    }

    function hideError() {
        errorMessage.classList.add('hidden');
        errorMessage.textContent = '';
    }

    function escapeHTML(str) {
        if (!str) return '';
        return str.replace(/[&<>'"]/g, 
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag])
        );
    }
});
