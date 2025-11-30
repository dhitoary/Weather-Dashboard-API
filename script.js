const apiKey = '3e4a567d3451d16128127b25db82e5a2';
const apiBase = 'https://api.openweathermap.org/data/2.5';

let currentCity = 'Jakarta';
let units = 'metric';
let autoUpdateInterval;

const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const suggestionsBox = document.getElementById('suggestions');
const refreshBtn = document.getElementById('refreshBtn');
const unitToggle = document.getElementById('unitToggle');
const themeToggle = document.getElementById('themeToggle');
const addToFavBtn = document.getElementById('addToFavBtn'); 
const loadingIndicator = document.getElementById('loading');
const errorMessage = document.getElementById('errorMessage');
const errorText = document.getElementById('errorText');
const weatherContent = document.getElementById('weatherContent');
const favoritesList = document.getElementById('favoritesList');

window.addEventListener('load', () => {
    loadTheme();
    loadFavoritesList();
    getWeatherData(currentCity);
    startAutoUpdate();
});


searchBtn.addEventListener('click', () => handleSearch());

cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleSearch();
});

function handleSearch() {
    const city = cityInput.value.trim();
    if (city) {
        currentCity = city;
        getWeatherData(city);
        suggestionsBox.innerHTML = '';
        cityInput.value = ''; 
    }
}

cityInput.addEventListener('input', () => {
    const query = cityInput.value.toLowerCase();
    showSuggestions(query);
});

refreshBtn.addEventListener('click', () => {
    getWeatherData(currentCity);
});

unitToggle.addEventListener('click', () => {
    units = units === 'metric' ? 'imperial' : 'metric';
    unitToggle.textContent = units === 'metric' ? '°C' : '°F';
    getWeatherData(currentCity);
});

themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    themeToggle.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
});

addToFavBtn.addEventListener('click', () => {
    toggleFavorite(currentCity);
});


function loadTheme() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-mode');
        themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
    }
}

function startAutoUpdate() {
    if (autoUpdateInterval) clearInterval(autoUpdateInterval);
    autoUpdateInterval = setInterval(() => {
        console.log('Auto-updating weather data...');
        getWeatherData(currentCity);
    }, 300000);
}

async function getWeatherData(city) {
    showLoading(true);
    errorMessage.classList.add('hidden');
    weatherContent.classList.add('hidden');

    try {
        const weatherResponse = await fetch(`${apiBase}/weather?q=${city}&units=${units}&appid=${apiKey}`);
        if (!weatherResponse.ok) throw new Error('Kota tidak ditemukan');
        const weatherData = await weatherResponse.json();

        currentCity = weatherData.name; 

        const forecastResponse = await fetch(`${apiBase}/forecast?q=${currentCity}&units=${units}&appid=${apiKey}`);
        if (!forecastResponse.ok) throw new Error('Gagal memuat ramalan cuaca');
        const forecastData = await forecastResponse.json();

        updateCurrentWeather(weatherData);
        updateForecast(forecastData);
        
        checkFavoriteStatus(currentCity);

        showLoading(false);
        weatherContent.classList.remove('hidden');
        
    } catch (error) {
        showLoading(false);
        showError(error.message);
    }
}

function updateCurrentWeather(data) {
    document.getElementById('cityName').textContent = `${data.name}, ${data.sys.country}`;
    
    const now = new Date();
    const options = { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' };
    document.getElementById('currentDate').textContent = now.toLocaleDateString('id-ID', options);
    
    document.getElementById('temperature').textContent = Math.round(data.main.temp) + '°';
    document.getElementById('weatherDesc').textContent = data.weather[0].description;
    document.getElementById('mainIcon').src = `https://openweathermap.org/img/wn/${data.weather[0].icon}@4x.png`;
    
    document.getElementById('windSpeed').textContent = data.wind.speed;
    document.getElementById('windUnit').textContent = units === 'metric' ? 'm/s' : 'mph';
    document.getElementById('humidity').textContent = data.main.humidity;
    
    const timeOptions = { hour: '2-digit', minute: '2-digit' };
    document.getElementById('lastUpdate').textContent = now.toLocaleTimeString('id-ID', timeOptions);
}

function updateForecast(data) {
    const forecastContainer = document.getElementById('forecastContainer');
    forecastContainer.innerHTML = '';

    const dailyData = data.list.filter(item => item.dt_txt.includes('12:00:00'));

    dailyData.forEach(day => {
        const date = new Date(day.dt * 1000);
        const dayName = date.toLocaleDateString('id-ID', { weekday: 'short' });
        const temp = Math.round(day.main.temp);
        const icon = day.weather[0].icon;

        const card = document.createElement('div');
        card.className = 'forecast-card';
        card.innerHTML = `
            <p style="font-weight:600">${dayName}</p>
            <img src="https://openweathermap.org/img/wn/${icon}.png" alt="icon">
            <p>${temp}°</p>
            <p style="font-size:0.8rem; opacity:0.8">${day.weather[0].main}</p>
        `;
        forecastContainer.appendChild(card);
    });
}

function getFavorites() {
    return JSON.parse(localStorage.getItem('weatherFavorites')) || [];
}

function checkFavoriteStatus(city) {
    const favorites = getFavorites();
    const icon = addToFavBtn.querySelector('i');
    
    if (favorites.includes(city)) {
        addToFavBtn.classList.add('active'); 
        icon.classList.remove('far'); 
        icon.classList.add('fas');  
    } else {
        addToFavBtn.classList.remove('active');
        icon.classList.remove('fas');
        icon.classList.add('far');
    }
}

function toggleFavorite(city) {
    let favorites = getFavorites();
    const index = favorites.indexOf(city);

    if (index === -1) {
        if (favorites.length >= 5) favorites.pop(); 
        favorites.unshift(city);
    } else {
        favorites.splice(index, 1);
    }

    localStorage.setItem('weatherFavorites', JSON.stringify(favorites));
    
    checkFavoriteStatus(city);
    loadFavoritesList();
}

function loadFavoritesList() {
    favoritesList.innerHTML = '';
    const favorites = getFavorites();
    
    if (favorites.length === 0) {
        favoritesList.innerHTML = '<p style="opacity:0.6; font-size:0.9rem;">Belum ada kota favorit.</p>';
        return;
    }

    favorites.forEach(city => {
        const btn = document.createElement('button');
        btn.textContent = city;
        btn.className = 'suggestion-item fav-btn'; 
        
        btn.addEventListener('click', () => {
            currentCity = city;
            getWeatherData(city);
        });
        
        favoritesList.appendChild(btn);
    });
}

function showSuggestions(query) {
    suggestionsBox.innerHTML = '';
    if (!query) return;

    const favorites = getFavorites();
    const matches = favorites.filter(city => city.toLowerCase().includes(query));

    matches.forEach(city => {
        const div = document.createElement('div');
        div.className = 'suggestion-item';
        div.textContent = city;
        div.onclick = () => {
            cityInput.value = city;
            currentCity = city;
            getWeatherData(city);
            suggestionsBox.innerHTML = '';
        };
        suggestionsBox.appendChild(div);
    });
}

function showLoading(show) {
    if (show) {
        loadingIndicator.classList.remove('hidden');
    } else {
        loadingIndicator.classList.add('hidden');
    }
}

function showError(message) {
    errorText.textContent = message;
    errorMessage.classList.remove('hidden');
}