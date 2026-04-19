function ProfileCard({ profile }) {
  const fields = [
    { key: "CGPA", val: profile.cgpa || null },
    { key: "Course", val: profile.course || null },
    { key: "Country", val: profile.country || null },
    { key: "Budget", val: profile.budgetLakh ? `₹${profile.budgetLakh}L` : null }
  ];

  return (
    <div className="sidebar-block">
      <span className="sidebar-label">Your Profile</span>
      <div className="profile-rows">
        {fields.map(({ key, val }) => (
          <div key={key} className="profile-row">
            <span className="key">{key}</span>
            <span className={`val${val ? "" : " empty"}`}>{val || "—"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default ProfileCard;
