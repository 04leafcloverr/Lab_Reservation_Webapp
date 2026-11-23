        const TIME_SLOTS = ['07:00', '07:30', '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', 
                          '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00'];

        const searchInput = document.getElementById('searchInput');
        const searchResults = document.getElementById('searchResults');
        const modal = document.getElementById('userProfileModal');
        const modalAvatar = document.getElementById('modalAvatar');
        const modalName = document.getElementById('modalName');
        const modalEmail = document.getElementById('modalEmail');
        const modalCollege = document.getElementById('modalCollege');
        const modalCourse = document.getElementById('modalCourse');

        searchInput.addEventListener('input', async function(e) {
            const searchTerm = e.target.value.toLowerCase().trim();

            if (searchTerm.length < 2) {
                searchResults.style.display = 'none';
                return;
            }

            try {
                const response = await fetch(`/search-users?q=${searchTerm}`);
                const users = await response.json();
                displaySearchResults(users);
            } catch(err) {
                console.error(err);
            }
        });

        document.addEventListener('click', function(e) {
            if (!searchInput.contains(e.target) && !searchResults.contains(e.target)) {
                searchResults.style.display = 'none';
            }
        });

        function displaySearchResults(users) {
            if (users.length === 0) {
                searchResults.innerHTML = '<div class="search-result-item" style="color:#999;">No users found</div>';
                searchResults.style.display = 'block';
                return;
            }

            let html = '';
            users.forEach(user => {
                // use data-user-id and event delegation
                html += `
                    <div class="search-result-item" data-user-id="${user._id}">
                        <div class="result-name">${user.name}</div>
                        <div class="result-email">${user.email}</div>
                    </div>
                `;
            });

            searchResults.innerHTML = html;
            searchResults.style.display = 'block';
        }

        searchResults.addEventListener('click', async function(e) {
            const item = e.target.closest('.search-result-item');
            if (!item) return;

            const userId = item.dataset.userId;
            if (!userId) return;

            try {
                const res = await fetch(`/user/${userId}`);
                const user = await res.json();

                modalAvatar.textContent = user.initials;
                modalName.textContent = user.name;
                modalEmail.innerHTML = `📧 ${user.email}`;
                modalCollege.textContent = user.college;
                modalCourse.textContent = user.course;

                modal.style.display = 'block';
                searchResults.style.display = 'none';
                searchInput.value = '';
            } catch (err) {
                console.error(err);
            }
        });

        async function showUserProfile(userId) {
            try {
                const response = await fetch(`/search-users?q=${userId}`); 
                const users = await response.json();
                const user = users.find(u => u._id === userId);
                if (!user) return;

                modalAvatar.textContent = user.initials;
                modalName.textContent = user.name;
                modalEmail.innerHTML = `📧 ${user.email}`;
                modalCollege.textContent = user.college;
                modalCourse.textContent = user.course;

                modal.style.display = 'block';
                searchResults.style.display = 'none';
                searchInput.value = '';
            } catch(err) {
                console.error(err);
            }
        }

        function closeUserModal() {
            modal.style.display = 'none';
        }

        window.onclick = function(event) {
            if (event.target == modal) {
                modal.style.display = 'none';
            }
        }

        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                modal.style.display = 'none';
                searchResults.style.display = 'none';
            }
        });

        document.getElementById('headerInitial').textContent = 'RR';

        // Update date display
        function updateDate() {
            const today = new Date();
            const month = today.getMonth() + 1;
            const day = today.getDate();
            const year = today.getFullYear();
            document.getElementById('dateDisplay').textContent = `${month}/${day}/${year}`;
        }

        // Load and display reservations
        function loadReservations() {
            const lab1Reservations = JSON.parse(localStorage.getItem('userReservations')) || [];
            const lab2Reservations = JSON.parse(localStorage.getItem('userReservationsLab2')) || [];
            const lab3Reservations = JSON.parse(localStorage.getItem('userReservationsLab3')) || [];
            
            const allReservations = [
                ...lab1Reservations.map(r => ({...r, lab: 'Lab 1'})),
                ...lab2Reservations.map(r => ({...r, lab: 'Lab 2'})),
                ...lab3Reservations.map(r => ({...r, lab: 'Lab 3'}))
            ];

            const reservationsList = document.getElementById('reservationsList');
            
            if (allReservations.length === 0) {
                reservationsList.innerHTML = '<div class="no-reservations">No reservations yet</div>';
                return;
            }

            // Sort by date and time
            allReservations.sort((a, b) => {
                const dateCompare = new Date(a.date) - new Date(b.date);
                if (dateCompare !== 0) return dateCompare;
                return TIME_SLOTS.indexOf(a.startTime) - TIME_SLOTS.indexOf(b.startTime);
            });

            reservationsList.innerHTML = allReservations.map(reservation => {
                const date = new Date(reservation.date);
                const formattedDate = `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()}`;
                const startIndex = TIME_SLOTS.indexOf(reservation.startTime);
                const endTimeIndex = startIndex + reservation.duration - 1;
                const endTime = TIME_SLOTS[endTimeIndex] || reservation.startTime;
                
                // Get seat label based on lab
                let seatLabel = `Seat ${reservation.seatNumber}`;
                if (reservation.lab === 'Lab 1') {
                    seatLabel = `A${String(reservation.seatNumber).padStart(2, '0')}`;
                } else if (reservation.lab === 'Lab 2') {
                    seatLabel = `B${String(reservation.seatNumber).padStart(2, '0')}`;
                } else if (reservation.lab === 'Lab 3') {
                    seatLabel = `C${String(reservation.seatNumber).padStart(2, '0')}`;
                }
                
                return `
                    <div class="reservation-item">
                        <strong>${reservation.lab} - ${seatLabel}</strong><br>
                        ${formattedDate} | ${formatTime(reservation.startTime)} - ${formatTime(endTime)}
                    </div>
                `;
            }).join('');
        }

        function formatTime(time) {
            const [hours, minutes] = time.split(':');
            const hour = parseInt(hours);
            const ampm = hour >= 12 ? 'PM' : 'AM';
            const displayHour = hour > 12 ? hour - 12 : (hour === 0 ? 12 : hour);
            return `${displayHour}:${minutes} ${ampm}`;
        }

        // Initialize
        updateDate();
        loadReservations();

        // Refresh reservations every 5 seconds
        setInterval(loadReservations, 5000);