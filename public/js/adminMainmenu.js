        function updateDate() {
            const today = new Date();
            const month = today.getMonth() + 1;
            const day = today.getDate();
            const year = today.getFullYear();
            document.getElementById('dateDisplay').textContent = `${month}/${day}/${year}`;
        }

        // Calculate statistics
        function updateStats() {
            const today = new Date().toISOString().split('T')[0];
            
            const lab1Reservations = JSON.parse(localStorage.getItem('userReservations')) || [];
            const lab2Reservations = JSON.parse(localStorage.getItem('userReservationsLab2')) || [];
            const lab3Reservations = JSON.parse(localStorage.getItem('userReservationsLab3')) || [];
            
            // Filter for today's reservations
            const lab1Today = lab1Reservations.filter(r => r.date === today);
            const lab2Today = lab2Reservations.filter(r => r.date === today);
            const lab3Today = lab3Reservations.filter(r => r.date === today);
            
            // Count unique seats occupied
            const lab1Seats = new Set(lab1Today.map(r => r.seatNumber)).size;
            const lab2Seats = new Set(lab2Today.map(r => r.seatNumber)).size;
            const lab3Seats = new Set(lab3Today.map(r => r.seatNumber)).size;
            
            const totalReservations = lab1Today.length + lab2Today.length + lab3Today.length;
            
            document.getElementById('totalReservations').textContent = totalReservations;
            document.getElementById('lab1Occupied').textContent = `${lab1Seats}/12`;
            document.getElementById('lab2Occupied').textContent = `${lab2Seats}/12`;
            document.getElementById('lab3Occupied').textContent = `${lab3Seats}/12`;
        }

        // Initialize
        updateDate();
        updateStats();

        // Refresh stats every 5 seconds
        setInterval(updateStats, 5000);