// Configuration
        const TOTAL_SEATS = 12;
        const TIME_SLOTS = ['07:00', '07:30', '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', 
                          '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00'];

        // Hardcoded sample users
        const SAMPLE_USERS = [
            { id: 1, name: 'Juan Dela Cruz', studentId: '12012345', email: 'juan.delacruz@dlsu.edu.ph', isAnonymous: false},
            { id: 2, name: 'Maria Santos', studentId: '12012346', email: 'maria.santos@dlsu.edu.ph', isAnonymous: false},
            { id: 3, name: 'Annie Muse', studentId: 'ANON001', email: 'anonymous@system', isAnonymous: true},
            { id: 4, name: 'Pedro Reyes', studentId: '12012347', email: 'pedro.reyes@dlsu.edu.ph', isAnonymous: false},
            { id: 5, name: 'Ana Garcia', studentId: '12012348', email: 'ana.garcia@dlsu.edu.ph', isAnonymous: false}
        ];

        // Current logged-in user (hardcoded)
        const CURRENT_USER = { 
            id: 6, 
            name: 'Your Name', 
            studentId: '12012349', 
            email: 'you@dlsu.edu.ph' 
        };

        // Hardcoded existing reservations
        const EXISTING_RESERVATIONS = [
            { seatNumber: 1, startTime: '07:30', duration: 3, userId: 1, userName: 'Juan Dela Cruz', isAnonymous: false},
            { seatNumber: 2, startTime: '09:00', duration: 4, userId: 2, userName: 'Maria Santos', isAnonymous: false},
            { seatNumber: 3, startTime: '07:00', duration: 1, userId: 3, userName: 'Annie Muse', isAnonymous: true},
            { seatNumber: 3, startTime: '11:00', duration: 3, userId: 3, userName: 'Annie Muse', isAnonymous: true},
            { seatNumber: 4, startTime: '12:30', duration: 5, userId: 4, userName: 'Pedro Reyes' , isAnonymous: false},
            { seatNumber: 5, startTime: '08:00', duration: 4, userId: 5, userName: 'Ana Garcia', isAnonymous: false},
            { seatNumber: 8, startTime: '13:00', duration: 3, userId: 5, userName: 'Ana Garcia', isAnonymous: false},
            { seatNumber: 10, startTime: '10:00', duration: 3, userId: 1, userName: 'Juan Dela Cruz', isAnonymous: false},
        ];

        // User reservations (stored in localStorage)
        let userReservations = JSON.parse(localStorage.getItem('userReservations')) || [];

        // State management
        let selectedSeats = new Set();
        let maintenanceSeats = new Set(JSON.parse(localStorage.getItem('maintenanceSeats')) || []);

        // Combine existing reservations with user's reservations
        function getAllReservations() {
            return [...EXISTING_RESERVATIONS, ...userReservations];
        }

        // Initialize the page
        document.addEventListener('DOMContentLoaded', function() {
            const today = new Date().toISOString().split('T')[0];
            document.getElementById('reservationDate').value = today;
            document.getElementById('filterDate').value = today;
            
            document.getElementById('reservationDate').min = today;
            document.getElementById('filterDate').min = today;
            
            const maxDate = new Date();
            maxDate.setDate(maxDate.getDate() + 7);
            const maxDateStr = maxDate.toISOString().split('T')[0];
            document.getElementById('reservationDate').max = maxDateStr;
            document.getElementById('filterDate').max = maxDateStr;
            
            generateSeats();
            generateChart();
            updateReservationInfo();
            updateAvailability();
        });

        function generateSeats() {
            const seatsGrid = document.getElementById('seatsGrid');
            seatsGrid.innerHTML = '';
            
            const seatsPerColumn = 3;
            const columns = 4;
            
            for (let col = 0; col < columns; col++) {
                const column = document.createElement('div');
                column.className = 'seat-column';
                
                for (let row = 0; row < seatsPerColumn; row++) {
                    const seatNumber = col * seatsPerColumn + row + 1;
                    
                    const seat = document.createElement('div');
                    seat.className = 'seat';
                    seat.id = `seat-${seatNumber}`;
                    seat.onclick = () => toggleSeat(seatNumber);
                    
                    seat.innerHTML = `
                        <div class="seat-icon">
                            <img src="/images/seat-empty-removebg-preview.png" alt="Seat ${seatNumber}" id="seat-icon-${seatNumber}">
                            <div class="seat-tooltip" id="seat-tooltip-${seatNumber}"></div>
                        </div>
                        <div class="seat-label">Seat ${seatNumber}</div>
                        <button style="font-size:11px; border:none; border-radius:4px; margin-top:4px; cursor:pointer; padding:2px 5px; min-width:135px;
                            background:${maintenanceSeats.has(seatNumber) ? '#4CAF50' : '#b82e40'}; font-weight:bold; color:white" 
                            onclick="toggleMaintenance(event, ${seatNumber})">${maintenanceSeats.has(seatNumber) ? 'Set Maintenance Complete' : 'Set Under Maintenance'}
                        </button>
                    `;
                    
                    column.appendChild(seat);
                }
                
                seatsGrid.appendChild(column);
            }
        }

        function generateChart() {
            const chartBody = document.getElementById('chartBody');
            chartBody.innerHTML = '';
            
            const allReservations = getAllReservations();
            
            for (let seat = 1; seat <= TOTAL_SEATS; seat++) {
                const row = document.createElement('tr');
                row.innerHTML = `<td class="seat-label-cell">Seat ${seat}</td>`;
                
                TIME_SLOTS.forEach(time => {
                    const cell = document.createElement('td');
                    cell.className = 'time-slot';
                    cell.dataset.seat = seat;
                    cell.dataset.time = time;
                    
                    const reservation = findReservationForSlot(seat, time, allReservations);
                    if (reservation) {
                        cell.classList.add('slot-reserved');
                    } else {
                        cell.addEventListener('click', function() {
                            handleChartClick(seat, time);
                        });
                    }
                    
                    row.appendChild(cell);
                });
                
                chartBody.appendChild(row);
            }
        }

        function findReservationForSlot(seatNumber, timeSlot, reservations) {
            for (let reservation of reservations) {
                if (reservation.seatNumber === seatNumber) {
                    const startIndex = TIME_SLOTS.indexOf(reservation.startTime);
                    const endIndex = startIndex + reservation.duration;
                    const currentIndex = TIME_SLOTS.indexOf(timeSlot);
                    
                    if (currentIndex >= startIndex && currentIndex < endIndex) {
                        return reservation;
                    }
                }
            }
            return null;
        }

        function handleChartClick(seat, time) {
            document.getElementById('startTime').value = time;
            
            if (!selectedSeats.has(seat)) {
                toggleSeat(seat);
            }
            
            updateChartDisplay();
        }

        function toggleSeat(seatNumber) {
            const maxSeats = 5;
            
            if (selectedSeats.has(seatNumber)) {
                selectedSeats.delete(seatNumber);
                updateSeatDisplay(seatNumber);
            } else {
                if (selectedSeats.size >= maxSeats) {
                    showNotification('You can only select up to 5 seats at a time.', 'error');
                    return;
                }
                
                const startTime = document.getElementById('startTime').value;
                const duration = parseInt(document.getElementById('duration').value);
                
                if (isSeatAvailable(seatNumber, startTime, duration)) {
                    selectedSeats.add(seatNumber);
                    updateSeatDisplay(seatNumber);
                } else {
                    showNotification('This seat is not available for the selected time slot.', 'error');
                    return;
                }
            }
            
            updateReservationInfo();
            updateChartDisplay();
            updateButtons();
        }

        function toggleMaintenance(event, seatNumber){
            event.stopPropagation();

            if(maintenanceSeats.has(seatNumber)){
                maintenanceSeats.delete(seatNumber);
            } else{
                maintenanceSeats.add(seatNumber);
                selectedSeats.delete(seatNumber);
            }

            localStorage.setItem('maintenanceSeats', JSON.stringify([...maintenanceSeats]));
            generateSeats();
            generateChart();
            updateAvailability();
        }

        function isSeatAvailable(seatNumber, startTime, duration) {
            if(maintenanceSeats.has(seatNumber)){
                return false;
            }

            const startIndex = TIME_SLOTS.indexOf(startTime);
            
            if (startIndex + duration > TIME_SLOTS.length) {
                return false;
            }
            
            const allReservations = getAllReservations();
            
            for (let i = 0; i < duration; i++) {
                const checkTime = TIME_SLOTS[startIndex + i];
                if (findReservationForSlot(seatNumber, checkTime, allReservations)) {
                    return false;
                }
            }
            
            return true;
        }

        function updateSeatDisplay(seatNumber) {
            const seatIcon = document.getElementById(`seat-icon-${seatNumber}`);
            const seatElement = document.getElementById(`seat-${seatNumber}`);
            const tooltip = document.getElementById(`seat-tooltip-${seatNumber}`);

            if(maintenanceSeats.has(seatNumber)){
                seatIcon.src = '/images/seat-occupied-removebg-preview.png';
                seatElement.classList.add('disabled');
                tooltip.textContent = 'Under Maintenance';
                return;
            }
            
            if (selectedSeats.has(seatNumber)) {
                seatIcon.src = '/images/seat-selected-removebg-preview.png';
                tooltip.textContent = 'Selected';
            } else {
                const startTime = document.getElementById('startTime').value;
                const duration = parseInt(document.getElementById('duration').value);
                const allReservations = getAllReservations();
                
                const reservation = findReservationForSlot(seatNumber, startTime, allReservations);
                
                if (reservation) {
                    seatIcon.src = '/images/seat-occupied-removebg-preview.png';
                    seatElement.classList.add('disabled');
                    
                    const startIndex = TIME_SLOTS.indexOf(reservation.startTime);
                    const endIndex = startIndex + reservation.duration;
                    const endTime = TIME_SLOTS[endIndex];
                    const displayName = reservation.isAnonymous ? `${reservation.userName} (Anonymous)` : reservation.userName;

                    tooltip.innerHTML = `
                        <strong>${displayName}</strong><br>
                        ${formatTime(reservation.startTime)} - ${formatTime(endTime)}
                    `;
                } else if (!isSeatAvailable(seatNumber, startTime, duration)) {
                    seatIcon.src = '/images/seat-occupied-removebg-preview.png';
                    seatElement.classList.add('disabled');
                    tooltip.textContent = 'Occupied';
                } else {
                    seatIcon.src = '/images/seat-empty-removebg-preview.png';
                    seatElement.classList.remove('disabled');
                    tooltip.textContent = '';
                }
            }
        }

        function updateReservationInfo() {
            const infoDiv = document.getElementById('selectedSeatsInfo');
            const startTime = document.getElementById('startTime').value;
            const duration = parseInt(document.getElementById('duration').value);
            const date = document.getElementById('reservationDate').value;
            
            let html = '';
            
            // Show existing confirmed reservations
            if (userReservations.length > 0) {
                html += '<div style="margin-bottom: 15px;"><strong style="color: #2d8f45;">✓ Confirmed Reservations:</strong></div>';
                
                userReservations.forEach((reservation, index) => {
                    const startIndex = TIME_SLOTS.indexOf(reservation.startTime);
                    const endIndex = startIndex + reservation.duration;
                    const endTime = TIME_SLOTS[endIndex];
                    
                    html += `
                        <div class="reservation-item">
                            <div class="reservation-item-header">
                                <span class="reservation-item-seat">Seat ${reservation.seatNumber}</span>
                                <div class="reservation-buttons">
                                    <button class="btn-edit-single" onclick="editReservation(${index})">Edit</button>
                                    <button class="btn-cancel-single" onclick="cancelReservation(${index})">Cancel</button>
                                </div>
                            </div>
                            <div class="reservation-item-details">
                                ${formatStudentName(reservation)}<br>
                                ${new Date(reservation.date).toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric'})}<br>
                                ${formatTime(reservation.startTime)} - ${formatTime(endTime)} (${reservation.duration * 30} min)
                            </div>
                        </div>
                    `;
                });
            }
            
            // Show current selection
            if (selectedSeats.size > 0) {
                const startIndex = TIME_SLOTS.indexOf(startTime);
                const endIndex = startIndex + duration;
                const endTime = TIME_SLOTS[endIndex];
                
                html += '<div style="margin-top: 15px; margin-bottom: 10px;"><strong style="color: #ff9800;">⏳ Current Selection:</strong></div>';
                
                Array.from(selectedSeats).sort((a, b) => a - b).forEach(seatNumber => {
                    html += `
                        <div class="reservation-item" style="border-left-color: #ff9800; background-color: #fff8e1;">
                            <div class="reservation-item-header">
                                <span class="reservation-item-seat" style="color: #f57c00;">Seat ${seatNumber}</span>
                            </div>
                            <div class="reservation-item-details">
                                ${new Date(date).toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric'})}<br>
                                ${formatTime(startTime)} - ${formatTime(endTime)} (${duration * 30} min)
                            </div>
                        </div>
                    `;
                });
            }
            
            if (html == '') {
                html = '<p style="text-align: center; color: #999; padding: 20px;">No reservations</p>';
            }
            
            infoDiv.innerHTML = html;
        }

        function formatStudentName(reservation){
            if(reservation.isAnonymous){
                return `${reservation.userName} (Anonymous)`;
            }
            return reservation.userName;
        }

        function formatTime(time) {
            const [hours, minutes] = time.split(':');
            const hour = parseInt(hours);
            const ampm = hour >= 12 ? 'PM' : 'AM';
            const displayHour = hour > 12 ? hour - 12 : (hour === 0 ? 12 : hour);
            return `${displayHour}:${minutes} ${ampm}`;
        }

        function updateChartDisplay() {
            const startTime = document.getElementById('startTime').value;
            const duration = parseInt(document.getElementById('duration').value);
            const startIndex = TIME_SLOTS.indexOf(startTime);
            
            document.querySelectorAll('.time-slot').forEach(cell => {
                if (!cell.classList.contains('slot-reserved')) {
                    cell.classList.remove('slot-selected');
                }
            });
            
            selectedSeats.forEach(seat => {
                for (let i = 0; i < duration; i++) {
                    const time = TIME_SLOTS[startIndex + i];
                    if (time) {
                        const cell = document.querySelector(`[data-seat="${seat}"][data-time="${time}"]`);
                        if (cell && !cell.classList.contains('slot-reserved')) {
                            cell.classList.add('slot-selected');
                        }
                    }
                }
            });
        }

        function updateAvailability() {
            const startTime = document.getElementById('startTime').value;
            const duration = parseInt(document.getElementById('duration').value);
            
            const unavailableSeats = [];
            selectedSeats.forEach(seat => {
                if (!isSeatAvailable(seat, startTime, duration)) {
                    unavailableSeats.push(seat);
                }
            });
            
            unavailableSeats.forEach(seat => {
                selectedSeats.delete(seat);
            });
            
            if (unavailableSeats.length > 0) {
                showNotification('Some selected seats are no longer available and have been deselected.', 'info');
            }
            
            for (let seat = 1; seat <= TOTAL_SEATS; seat++) {
                updateSeatDisplay(seat);
            }
            
            updateReservationInfo();
            updateChartDisplay();
            updateButtons();
        }

        function updateButtons() {
            const confirmBtn = document.getElementById('confirmBtn');
            const cancelBtn = document.getElementById('cancelBtn');
            
            if (selectedSeats.size > 0) {
                confirmBtn.disabled = false;
                cancelBtn.disabled = false;
            } else {
                confirmBtn.disabled = true;
                cancelBtn.disabled = true;
            }
        }

        function confirmReservation() {
            if (selectedSeats.size === 0) {
                showNotification('Please select at least one seat.', 'error');
                return;
            }
            
            const startTime = document.getElementById('startTime').value;
            const duration = parseInt(document.getElementById('duration').value);
            const date = document.getElementById('reservationDate').value;
            const isAnonymous = false;
            const firstName = document.getElementById('stdntFN').value.trim();
            const lastName = document.getElementById('stdntLN').value.trim();
            const studentId = document.getElementById('stdntID').value.trim();
            const studentEmail = document.getElementById('stdntEmail').value.trim();

            if(!firstName || !lastName || !studentId || !studentEmail){
                showNotification('Please fill in all student details.', 'error');
                return;
            }
            
            const newReservations = Array.from(selectedSeats).map(seatNumber => ({
                seatNumber: seatNumber,
                startTime: startTime,
                duration: duration,
                userId: CURRENT_USER.id,
                userName: `${firstName} ${lastName}`, // lab tech is able to view, even if anonymously reserved
                isAnonymous: isAnonymous,
                date: date,
                createdAt: new Date().toISOString()
            }));
            
            userReservations.push(...newReservations);
            localStorage.setItem('userReservations', JSON.stringify(userReservations));
            
            const startIndex = TIME_SLOTS.indexOf(startTime);
            const endTime = TIME_SLOTS[startIndex + duration];
            const seatsText = Array.from(selectedSeats).sort((a, b) => a - b).join(', ');
            
            showNotification(
                `✓ Reservation Confirmed!\n\nSeats: ${seatsText}\nDate: ${new Date(date).toLocaleDateString()}\nTime: ${formatTime(startTime)} - ${formatTime(endTime)}\n\nEmail sent to ${CURRENT_USER.email}`, 
                'success'
            );
            
            selectedSeats.clear();
            generateChart();
            updateReservationInfo();
            updateAvailability();
        }

        function editReservation(index){
            const reservation = userReservations[index];
            const newSeat = prompt(`Editing reservation for ${reservation.userName}.\nCurrent seat: ${reservation.seatNumber}\n\nEnter new Seat (1-12):`);

            if(newSeat === null){
                return;
            }

            const newSeatNum = parseInt(newSeat);
            if(isNaN(newSeatNum) || newSeatNum < 1 || newSeatNum > TOTAL_SEATS){
                showNotification('Invalid number', 'error');
                return;
            }

            if(!isSeatAvailable(newSeatNum,reservation.startTime,reservation.duration)){
                showNotification(`Seat ${newSeatNum} not available.`, 'error');
                return;
            }

            userReservations[index].seatNumber = newSeatNum;
            localStorage.setItem('userReservations', JSON.stringify(userReservations));

            showNotification(`Reservation updated for Seat ${reservation.seatNumber}.`, 'success');
                
            generateChart();
            updateReservationInfo();
            updateAvailability();
        }

        function cancelReservation(index) {
            const reservation = userReservations[index];
            
            if (confirm(`Cancel reservation for Seat ${reservation.seatNumber}?`)) {
                userReservations.splice(index, 1);
                localStorage.setItem('userReservations', JSON.stringify(userReservations));
                
                showNotification(`Reservation for Seat ${reservation.seatNumber} cancelled.\n${reservation.userName} has been sent a notification via email to rebook.`, 'info');
                
                generateChart();
                updateReservationInfo();
                updateAvailability();
            }
        }

        function cancelSelection() {
            selectedSeats.clear();
            updateReservationInfo();
            updateAvailability();
        }

        function applyFilter() {
            const filterDate = document.getElementById('filterDate').value;
            const filterStartTime = document.getElementById('filterStartTime').value;
            const filterEndTime = document.getElementById('filterEndTime').value;
            
            if (!filterDate) {
                showNotification('Please select a date to filter.', 'error');
                return;
            }
            
            const startIndex = TIME_SLOTS.indexOf(filterStartTime);
            const endIndex = TIME_SLOTS.indexOf(filterEndTime);
            
            if (startIndex >= endIndex) {
                showNotification('End time must be after start time.', 'error');
                return;
            }
            
            let availableSeats = [];
            const allReservations = getAllReservations();
            
            for (let seat = 1; seat <= TOTAL_SEATS; seat++) {
                let isAvailable = true;
                
                for (let i = startIndex; i < endIndex; i++) {
                    const checkTime = TIME_SLOTS[i];
                    if (findReservationForSlot(seat, checkTime, allReservations)) {
                        isAvailable = false;
                        break;
                    }
                }
                
                if (isAvailable) {
                    availableSeats.push(seat);
                }
            }
            
            if (availableSeats.length === 0) {
                showNotification('No seats available for the selected time range.', 'info');
            } else {
                showNotification(
                    `Available seats for ${formatTime(filterStartTime)} - ${formatTime(filterEndTime)}:\n\nSeats: ${availableSeats.join(', ')}\n\nTotal: ${availableSeats.length} seat(s) available`, 
                    'success'
                );
            }
        }

        function showNotification(message, type = 'info') {
            const notification = document.createElement('div');
            notification.className = `notification ${type}`;
            notification.style.whiteSpace = 'pre-line';
            notification.textContent = message;
            document.body.appendChild(notification);
            
            setTimeout(() => {
                notification.style.animation = 'slideOut 0.3s ease-out';
                setTimeout(() => {
                    document.body.removeChild(notification);
                }, 300);
            }, 4000);
        }

        // Search functionality
        document.getElementById('searchInput').addEventListener('input', function(e) {
            const searchTerm = e.target.value.toLowerCase();
            
            if (searchTerm.startsWith('seat ') || (!isNaN(searchTerm) && searchTerm !== '')) {
                const seatNumber = parseInt(searchTerm.replace('seat ', ''));
                
                if (seatNumber >= 1 && seatNumber <= TOTAL_SEATS) {
                    const seatElement = document.getElementById(`seat-${seatNumber}`);
                    seatElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    seatElement.style.animation = 'pulse 1s';
                    setTimeout(() => {
                        seatElement.style.animation = '';
                    }, 1000);
                }
            } else if (searchTerm.length > 2) {
                const allReservations = getAllReservations();
                const foundSeats = [];
                
                allReservations.forEach(reservation => {
                    if (reservation.userName.toLowerCase().includes(searchTerm)) {
                        if (!foundSeats.includes(reservation.seatNumber)) {
                            foundSeats.push(reservation.seatNumber);
                        }
                    }
                });
                
                if (foundSeats.length > 0) {
                    showNotification(`Found user "${searchTerm}" in seat(s): ${foundSeats.sort((a,b) => a-b).join(', ')}`, 'info');
                    
                    const firstSeat = document.getElementById(`seat-${foundSeats[0]}`);
                    firstSeat.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    firstSeat.style.animation = 'pulse 1s';
                    setTimeout(() => {
                        firstSeat.style.animation = '';
                    }, 1000);
                }
            }
        });

        function clearMyReservations() {
            if (confirm('Are you sure you want to clear all your reservations?')) {
                userReservations = [];
                localStorage.removeItem('userReservations');
                generateChart();
                updateReservationInfo();
                updateAvailability();
                showNotification('All your reservations have been cleared.', 'info');
            }
        }

        window.clearMyReservations = clearMyReservations;