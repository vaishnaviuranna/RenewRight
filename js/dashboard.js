import {protect, load, status, row} from './common.js';
const page = location.pathname.split('/').pop();
// Count document status
function count(records) {
    let active = 0, soon = 0, expired = 0;
    for (let item of records) {
        if (status(item) === 'Active')
            active++;
        else if (status(item) === 'Expired')
            expired++;
        else
            soon++;
    }
    return [active, soon, expired];
}
// Dashboard
if (page === 'dashboard.html') {
    protect(function(user) {
        load(user, function(records) {
            let c = count(records);
            document.getElementById('total').textContent = records.length;
            document.getElementById('active').textContent = c[0];
            document.getElementById('soon').textContent = c[1];
            document.getElementById('expired').textContent = c[2];
        });
    });
}
// Reports
if (page === 'reports.html') {
    protect(function(user) {
        load(user, function(records) {
            let rows = document.getElementById('rows');
            rows.textContent = '';
            document.getElementById('total').textContent = records.length;
            let categories = ['Identity', 'Travel', 'Vehicle',
                              'Education', 'Finance', 'Other'];
            for (let item of records) {
                if (!categories.includes(item.category))
                    categories.push(item.category);
            }
            for (let category of categories) {
                let items = records.filter(item => item.category === category);
                let c = count(items);
                rows.appendChild(row([category, c[0], c[1], c[2]]));
            }
        });
    });
}
// APIs
if (page === 'tools.html') {
    protect(function(user) {});
    // PIN Code API
    document.getElementById('pinBtn').onclick = async function() {
        let pin = document.getElementById('pin').value.trim();
        let result = document.getElementById('pinResult');
        if (!/^[1-9][0-9]{5}$/.test(pin)) return alert('Enter valid PIN');
        try {
            let res = await fetch('https://api.postalpincode.in/pincode/' + pin);
            let data = await res.json();
            if (data[0].Status === 'Success') {
                let p = data[0].PostOffice[0];
                result.textContent = p.District + ', ' + p.State;
            } else {
                result.textContent = 'PIN not found';
            }
        } catch (e) {
            result.textContent = 'API unavailable';
        }
    };
    // Currency API
    document.getElementById('feeBtn').onclick = async function() {
        let input = document.getElementById('amount').value;
        let amount = Number(input);
        let result = document.getElementById('feeResult');
        if (input === '' || !Number.isFinite(amount) || amount < 0) return alert('Enter valid amount');
        try {
            let res = await fetch('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=INR');
            let data = await res.json();
            result.textContent = 'INR: ' + (amount * data.rates.INR).toFixed(2);
        } catch (e) {
            result.textContent = 'API unavailable';
        }
    };
}