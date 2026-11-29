// enot621 - search.js

// -----------------------------
// RETRIEVING AND DISPLAYING POSTS
// -----------------------------

const modsList = [];
const tagList = [];

let selectedSuggestion = -1;

async function fetchMods() {
    try {
        const response = await fetch('InvList.json');

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        modsList.push(...await response.json());

        buildTagList();

        if (localStorage.getItem("autosearch") == "true") {
            displayMods(modsList);
        }
    } catch (error) {
        console.error("Failed to load posts:", error);
		document.getElementById('modGrid').style.display = "block";
		document.getElementById('modGrid').style.padding = "5px";
		document.getElementById('modGrid').innerHTML = "Posts failed to load - " + error;
    }
}

// -----------------------------
// BUILD TAG DATABASE
// -----------------------------

function buildTagList() {
    const tagCounts = {};
    const artistCounts = {};

    modsList.forEach(mod => {
        // Regular tags
        let tags = mod.Tags || [];

        if (typeof tags === "string") {
            tags = tags.split(/\s+/);
        }

        tags.forEach(tag => {
            tag = tag.trim().toLowerCase();
            if (!tag) return;

            tagCounts[tag] = (tagCounts[tag] || 0) + 1;
        });

        // Artists (single string, NOT an array)
        const artist = (mod.artist || "").trim().toLowerCase();

        if (artist) {
            artistCounts[artist] = (artistCounts[artist] || 0) + 1;
        }
    });

    tagList.length = 0;

    // Add regular tags
    Object.entries(tagCounts).forEach(([name, count]) => {
        tagList.push({
            name,
            count,
            type: "tag"
        });
    });

    // Add artists
    Object.entries(artistCounts).forEach(([name, count]) => {
        tagList.push({
            name,
            count,
            type: "artist"
        });
    });

    tagList.sort((a, b) => a.name.localeCompare(b.name));
}

// -----------------------------
// DISPLAY POSTS
// -----------------------------

function displayMods(mods) {
    const modGrid = document.getElementById('modGrid');
    modGrid.innerHTML = '';

    mods.forEach(mod => {
        const modCard = document.createElement('div');
        modCard.classList.add('foto-card');

        const link = document.createElement('a');
        link.href = `posts.html?post=${encodeURIComponent(mod.Image)}`;
        link.style.color = "white";

        const img = document.createElement('img');
        img.src = `assets/post-images/${mod.Image}`;
        img.alt = mod.Description || "";
        img.title = mod.Description || "";
        img.style.borderRadius = "10px";

        link.appendChild(img);
        modCard.appendChild(link);
        modGrid.appendChild(modCard);
    });
}

// -----------------------------
// SEARCH POSTS
// -----------------------------

function searchMods() {
    const query = document.getElementById('searchInput').value.trim();
    const searchTerms = query.split(/\s+/).filter(Boolean);

    hideAutocomplete();

    const filteredMods = modsList.filter(mod => {
        if (searchTerms.length === 0) return true;

        const tagsString = Array.isArray(mod.Tags)
            ? mod.Tags.join(' ')
            : (mod.Tags || '');

        const modContent = `
            ${mod.Description || ''}
            ${mod.Image || ''}
            ${mod.Source || ''}
            ${tagsString}
            ${mod.artist || ''}
        `.toLowerCase();

        return searchTerms.every(term => {
            const isNegative = term.startsWith('-');
            const actualTerm = isNegative
                ? term.substring(1)
                : term;

            if (!actualTerm) return true;

            const matches = modContent.includes(actualTerm.toLowerCase());

            return isNegative ? !matches : matches;
        });
    });

    displayMods(filteredMods);
}

// -----------------------------
// AUTOCOMPLETE
// -----------------------------

function searchAutocomplete() {
    const input = document.getElementById('searchInput');
    const suggestionBox = document.getElementById('searchSuggestions');

    const words = input.value.split(/\s+/);
    const currentWord = words[words.length - 1];

    const isNegative = currentWord.startsWith('-');

    const searchWord = isNegative
        ? currentWord.substring(1).toLowerCase()
        : currentWord.toLowerCase();

    if (!searchWord) {
        hideAutocomplete();
        return;
    }

    let matches = tagList.filter(item =>
        item.name.includes(searchWord)
    );

    matches.sort((a, b) => {
        const aStarts = a.name.startsWith(searchWord);
        const bStarts = b.name.startsWith(searchWord);

        if (aStarts !== bStarts) {
            return bStarts - aStarts;
        }

        return b.count - a.count;
    });

    matches = matches.slice(0, 10);

    suggestionBox.innerHTML = '';
    selectedSuggestion = -1;

    if (matches.length === 0) {
        hideAutocomplete();
        return;
    }

    matches.forEach(item => {
        const suggestion = document.createElement('div');

        suggestion.dataset.tag = item.name;
        suggestion.dataset.type = item.type;

        suggestion.classList.add('search-suggestion');

        if (item.type === "artist") {
            suggestion.classList.add('artist');
        }

        if (isNegative) {
            suggestion.classList.add('negative');
        }

        // Matching text
        const matchIndex = item.name.indexOf(searchWord);

        const before = item.name.substring(0, matchIndex);
        const matched = item.name.substring(
            matchIndex,
            matchIndex + searchWord.length
        );
        const after = item.name.substring(
            matchIndex + searchWord.length
        );

        suggestion.appendChild(document.createTextNode(before));

        const highlight = document.createElement('span');
        highlight.classList.add('tag-match');
        highlight.textContent = matched;

        suggestion.appendChild(highlight);
        suggestion.appendChild(document.createTextNode(after));

        // Category indicator
        const category = document.createElement('span');
        category.classList.add('tag-category');
        category.textContent = item.type === "artist"
            ? "ARTIST"
            : "TAG";

        suggestion.appendChild(category);

        // Post count
        const count = document.createElement('span');
        count.classList.add('tag-count');
        count.textContent = `${item.count} posts`;

        suggestion.appendChild(count);

        suggestion.addEventListener('mousedown', event => {
            event.preventDefault();
            selectSuggestion(item.name, isNegative);
        });

        suggestionBox.appendChild(suggestion);
    });

    suggestionBox.classList.add('active');
}

// -----------------------------
// SELECT AUTOCOMPLETE TAG
// -----------------------------

function selectSuggestion(tag, isNegative = false) {
    const input = document.getElementById('searchInput');

    const words = input.value.trimEnd().split(/\s+/);

    // Replace the last word currently being typed
    words.pop();

    // Add the completed tag
    words.push(isNegative ? `-${tag}` : tag);

    input.value = words.join(' ') + ' ';

    hideAutocomplete();

    input.focus();
}

// -----------------------------
// KEYBOARD NAVIGATION
// -----------------------------

function handleSearchKeydown(event) {
    const suggestionBox = document.getElementById('searchSuggestions');

    const suggestions = suggestionBox.querySelectorAll(
        '.search-suggestion'
    );

    // Enter
    if (event.key === 'Enter') {
        if (
            suggestionBox.classList.contains('active') &&
            selectedSuggestion >= 0 &&
            suggestions[selectedSuggestion]
        ) {
            event.preventDefault();

            const input = document.getElementById('searchInput');
            const currentWord = input.value.trim().split(/\s+/).pop();
            const isNegative = currentWord.startsWith('-');

            const tag = suggestions[selectedSuggestion]
                .childNodes[0]?.textContent || '';

            // Better to retrieve actual tag from the selected row
            const fullTag = tagList.find(t =>
                t.name === getSuggestionTag(selectedSuggestion)
            );

            if (fullTag) {
                selectSuggestion(fullTag.name, isNegative);
            }

            return;
        }

        // Otherwise execute search
        searchMods();
        return;
    }

    // Arrow Down
    if (event.key === 'ArrowDown') {
        if (!suggestionBox.classList.contains('active')) return;

        event.preventDefault();

        selectedSuggestion++;

        if (selectedSuggestion >= suggestions.length) {
            selectedSuggestion = 0;
        }

        updateSelectedSuggestion(suggestions);
        return;
    }

    // Arrow Up
    if (event.key === 'ArrowUp') {
        if (!suggestionBox.classList.contains('active')) return;

        event.preventDefault();

        selectedSuggestion--;

        if (selectedSuggestion < 0) {
            selectedSuggestion = suggestions.length - 1;
        }

        updateSelectedSuggestion(suggestions);
        return;
    }

    // Escape
    if (event.key === 'Escape') {
        hideAutocomplete();
    }
}

// -----------------------------
// AUTOCOMPLETE HELPERS
// -----------------------------

function getSuggestionTag(index) {
    const suggestions = document.querySelectorAll(
        '.search-suggestion'
    );

    if (!suggestions[index]) return null;

    // The tag is stored as a data attribute
    return suggestions[index].dataset.tag;
}

function updateSelectedSuggestion(suggestions) {
    suggestions.forEach((suggestion, index) => {
        suggestion.classList.toggle(
            'selected',
            index === selectedSuggestion
        );
    });
}

function hideAutocomplete() {
    const suggestionBox = document.getElementById('searchSuggestions');

    suggestionBox.classList.remove('active');
    suggestionBox.innerHTML = '';

    selectedSuggestion = -1;
}

// -----------------------------
// INITIALIZATION
// -----------------------------

window.onload = fetchMods;

// Hide suggestions if clicking elsewhere
document.addEventListener('click', event => {
    if (!event.target.closest('.search-container')) {
        hideAutocomplete();
    }
});