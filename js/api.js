/* Google Books API client for fetching book details & covers */

const GoogleBooksAPI = {
    /**
     * Fetch book details and cover image by ISBN or Title.
     * @param {string} query - ISBN or Title
     * @param {boolean} isIsbn - Whether the query is an ISBN
     * @returns {Promise<object|null>} Details from Google Books
     */
    async fetchBookInfo(query, isIsbn = false) {
        if (!query || query.trim() === '') return null;
        
        // Clean query
        const cleanQuery = query.trim().replace(/-/g, '');
        const urlQuery = isIsbn ? `isbn:${cleanQuery}` : encodeURIComponent(cleanQuery);
        const url = `https://www.googleapis.com/books/v1/volumes?q=${urlQuery}&maxResults=1`;

        // 1. Try Google Books API first
        try {
            const response = await fetch(url);
            if (response.ok) {
                const data = await response.json();
                if (data.items && data.items.length > 0) {
                    const info = data.items[0].volumeInfo;
                    let coverUrl = '';
                    
                    if (info.imageLinks) {
                        coverUrl = info.imageLinks.extraLarge || 
                                   info.imageLinks.large || 
                                   info.imageLinks.medium || 
                                   info.imageLinks.thumbnail || 
                                   info.imageLinks.smallThumbnail || '';
                    }
                    
                    if (coverUrl && coverUrl.startsWith('http://')) {
                        coverUrl = coverUrl.replace('http://', 'https://');
                    }

                    if (coverUrl) {
                        return {
                            title: info.title || '',
                            authors: info.authors ? info.authors.join(', ') : '',
                            publisher: info.publisher || '',
                            publishedDate: info.publishedDate || '',
                            description: info.description || '',
                            categories: info.categories || [],
                            pageCount: info.pageCount || 0,
                            isbn: info.industryIdentifiers ? 
                                  (info.industryIdentifiers.find(id => id.type === 'ISBN_13') || 
                                   info.industryIdentifiers.find(id => id.type === 'ISBN_10') || 
                                   {identifier: ''}).identifier : '',
                            coverUrl: coverUrl
                        };
                    }
                }
            }
        } catch (error) {
            console.warn('Google Books API failed, switching to Open Library fallback:', error);
        }

        // 2. Fallback to Open Library Covers and Search API
        console.log('Attempting Open Library fallback lookup for:', query);
        try {
            if (isIsbn || /^\d+$/.test(cleanQuery)) {
                const olData = await this.fetchFromOpenLibrary(cleanQuery);
                if (olData) return olData;
            }
            
            // Fallback by title search
            const olDataTitle = await this.fetchFromOpenLibraryByTitle(query);
            if (olDataTitle) return olDataTitle;
        } catch (fallbackError) {
            console.error('Open Library fallback failed:', fallbackError);
        }

        return null;
    },

    /**
     * Fetch cover using Open Library Covers and Search API by ISBN.
     */
    async fetchFromOpenLibrary(isbn) {
        if (!isbn) return null;
        const cleanIsbn = isbn.replace(/[-\s]/g, '');
        
        // Test direct cover link
        const directCoverUrl = `https://covers.openlibrary.org/b/isbn/${cleanIsbn}-L.jpg?default=false`;
        try {
            const checkRes = await fetch(directCoverUrl, { method: 'HEAD' });
            if (checkRes.ok) {
                return {
                    isbn: cleanIsbn,
                    coverUrl: directCoverUrl
                };
            }
        } catch (err) {
            console.warn('Direct Open Library link test failed, querying search API...', err);
        }

        // Query Open Library Search JSON API
        try {
            const searchUrl = `https://openlibrary.org/search.json?isbn=${cleanIsbn}&limit=1`;
            const response = await fetch(searchUrl);
            if (response.ok) {
                const searchData = await response.json();
                if (searchData.docs && searchData.docs.length > 0) {
                    const doc = searchData.docs[0];
                    let cover = '';
                    if (doc.cover_i) {
                        cover = `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`;
                    } else if (doc.isbn && doc.isbn.length > 0) {
                        cover = `https://covers.openlibrary.org/b/isbn/${doc.isbn[0]}-L.jpg`;
                    }
                    
                    return {
                        title: doc.title || '',
                        authors: doc.author_name ? doc.author_name.join(', ') : '',
                        isbn: cleanIsbn,
                        coverUrl: cover || `https://covers.openlibrary.org/b/isbn/${cleanIsbn}-L.jpg`,
                        description: doc.first_sentence ? doc.first_sentence.join(' ') : ''
                    };
                }
            }
        } catch (error) {
            console.error('Open Library search failed:', error);
        }

        // Return direct link anyway as final shot
        return {
            isbn: cleanIsbn,
            coverUrl: `https://covers.openlibrary.org/b/isbn/${cleanIsbn}-L.jpg`
        };
    },

    /**
     * Fetch cover using Open Library Search API by title.
     */
    async fetchFromOpenLibraryByTitle(title) {
        if (!title) return null;
        try {
            const searchUrl = `https://openlibrary.org/search.json?q=${encodeURIComponent(title)}&limit=1`;
            const response = await fetch(searchUrl);
            if (response.ok) {
                const searchData = await response.json();
                if (searchData.docs && searchData.docs.length > 0) {
                    const doc = searchData.docs[0];
                    let cover = '';
                    const isbn = doc.isbn ? doc.isbn[0] : '';
                    if (doc.cover_i) {
                        cover = `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`;
                    } else if (isbn) {
                        cover = `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`;
                    }
                    
                    return {
                        title: doc.title || title,
                        authors: doc.author_name ? doc.author_name.join(', ') : '',
                        isbn: isbn,
                        coverUrl: cover,
                        description: doc.first_sentence ? doc.first_sentence.join(' ') : ''
                    };
                }
            }
        } catch (error) {
            console.error('Open Library search by title failed:', error);
        }
        return null;
    },

    /**
     * Fallback cover builder using standard colorful linear gradients based on genre or text hashing.
     * @param {string} title 
     * @param {string} genre 
     * @returns {string} Inline CSS linear gradient
     */
    getGradientForGenre(title = '', genre = '') {
        const genres = {
            'technology': 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)',
            'fantasy': 'linear-gradient(135deg, #4c1d95 0%, #701a75 100%)',
            'fiction': 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%)',
            'science': 'linear-gradient(135deg, #065f46 0%, #0f766e 100%)',
            'biography': 'linear-gradient(135deg, #78350f 0%, #92400e 100%)',
            'thriller': 'linear-gradient(135deg, #7f1d1d 0%, #111827 100%)',
            'history': 'linear-gradient(135deg, #451a03 0%, #78350f 100%)'
        };

        const key = genre.toLowerCase().trim();
        if (genres[key]) return genres[key];
        
        // Simple hash to determine color for unmapped genres
        let hash = 0;
        const text = title + genre;
        for (let i = 0; i < text.length; i++) {
            hash = text.charCodeAt(i) + ((hash << 5) - hash);
        }
        
        const hue1 = Math.abs(hash % 360);
        const hue2 = (hue1 + 40) % 360;
        return `linear-gradient(135deg, hsl(${hue1}, 65%, 25%) 0%, hsl(${hue2}, 65%, 15%) 100%)`;
    }
};

window.GoogleBooksAPI = GoogleBooksAPI;
