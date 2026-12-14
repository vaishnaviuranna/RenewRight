import {auth, db} from './firebase-config.js';
import {onAuthStateChanged, signOut} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {collection, onSnapshot, doc, getDoc} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
export let preferences = {};
// Check login
export function protect(action) {
    onAuthStateChanged(auth, async function(user) {
        if (user) {
            try {
                let data = await getDoc(doc(db, 'users', user.uid));
                preferences = data.data() || {};
                action(user);
            } catch (e) { alert(e.message); }
        } else {
            location.href = 'login.html';
        }
    });
    document.getElementById('logout').onclick = async function() {
        try {
            await signOut(auth);
        } catch (e) { alert(e.message); }
    };
}
// Read documents
export function load(user, display) {
    onSnapshot(collection(db, 'users', user.uid, 'documents'),
        function(snapshot) {
            let records = [];
            snapshot.forEach(function(record) {
                let item = record.data();
                item.id = record.id;
                records.push(item);
            });
            display(records);
        },
        function(e) {
            alert(e.message);
        }
    );
}
// Check expiry
export function status(item) {
    let today = new Date();
    today.setHours(0, 0, 0, 0);
    let expiry = new Date(item.expiryDate + 'T00:00:00');
    let days = Math.round((expiry - today) / 86400000);
    if (days < 0) return 'Expired';
    else if (days <= (preferences.reminderDays || 30))
        return 'Expiring soon';
    else
        return 'Active';
}
// Create table row
export function row(values) {
    let tr = document.createElement('tr');
    for (let value of values) {
        let td = document.createElement('td');
        td.textContent = value;
        tr.appendChild(td);
    }
    return tr;
}
// Create button
export function button(text, action) {
    let b = document.createElement('button');
    b.textContent = text;
    b.className = 'btn btn-outline-primary btn-sm m-1';
    b.onclick = action;
    return b;
}