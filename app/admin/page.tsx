        <AdminDashboard
          usage={usage}
          people={people.map(({ lastActiveAt, createdAt, ...p }) => ({ ...p, createdAt: createdAt.toISOString(), lastActive: lastActiveAt?.toISOString() ?? null }))}
          log={log.map(({ id, type, userEmail, details, createdAt }) => ({ id, type, userEmail, details, createdAt: createdAt.toISOString() }))}
          todos={todos.map(t => ({ id: t.id, title: t.title, done: t.doneAt !== null }))}
          messages={messages.map(m => ({ id: m.id, email: m.email, message: m.message, createdAt: m.createdAt.toISOString() }))}
          quoteTags={quoteTags}
        />
      </PageContainer>
    </PageShell>
  );
}
