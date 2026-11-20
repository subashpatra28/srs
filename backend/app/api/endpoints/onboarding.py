from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.permissions import require_permission
from app.models.audit import AuditLog
from app.models.onboarding import OnboardingTask
from app.models.user import User
from app.models.onboarding_template import OnboardingTemplate
from app.models.onboarding_template_version import OnboardingTemplateVersion

router = APIRouter(prefix="/api/v1/onboarding", tags=["Onboarding"])


def _template_out(item: OnboardingTemplate) -> dict:
    return {"id": item.id, "name": item.name, "tasks": item.tasks_json, "isActive": bool(item.is_active)}


@router.get("/templates")
def list_templates(_: User = Depends(require_permission("users:read")), db: Session = Depends(get_db)):
    return [_template_out(item) for item in db.query(OnboardingTemplate).filter(OnboardingTemplate.is_active == 1).order_by(OnboardingTemplate.name).all()]


@router.post("/templates")
def create_template(payload: dict, admin: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    name = str(payload.get("name", "")).strip()[:120]
    tasks = payload.get("tasks")
    if not name or not isinstance(tasks, list) or not tasks:
        raise HTTPException(422, "name and a non-empty tasks list are required")
    normalized = []
    for task in tasks:
        title = str(task.get("title", "")).strip()[:200] if isinstance(task, dict) else ""
        if not title:
            raise HTTPException(422, "every template task requires a title")
        normalized.append({"title": title, "category": str(task.get("category", "General"))[:50], "notes": str(task.get("notes", ""))[:2000] or None})
    if db.query(OnboardingTemplate).filter(OnboardingTemplate.name == name).first():
        raise HTTPException(409, "Template already exists")
    item = OnboardingTemplate(name=name, tasks_json=normalized)
    db.add(item); db.flush()
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="onboarding.template_created", table_affected="onboarding_templates", details={"templateId": item.id, "taskCount": len(normalized)}))
    db.commit(); db.refresh(item)
    return _template_out(item)


@router.post("/templates/{template_id}/apply/{user_id}")
def apply_template(template_id: int, user_id: int, admin: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    template = db.get(OnboardingTemplate, template_id); target = db.get(User, user_id)
    if not template or not template.is_active or not target:
        raise HTTPException(404, "Template or user not found")
    existing_titles = {row.title for row in db.query(OnboardingTask).filter(OnboardingTask.user_id == target.id).all()}
    created = [OnboardingTask(user_id=target.id, title=task["title"], category=task.get("category", "General"), notes=task.get("notes"))
               for task in template.tasks_json if task["title"] not in existing_titles]
    skipped = len(template.tasks_json) - len(created)
    db.add_all(created)
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="onboarding.template_applied", table_affected="onboarding_tasks", details={"templateId": template.id, "userId": target.id, "created": len(created), "skipped": skipped}))
    db.commit()
    return {"templateId": template.id, "userId": target.id, "created": len(created), "skipped": skipped}


@router.put("/templates/{template_id}")
def update_template(template_id: int, payload: dict, admin: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    item = db.get(OnboardingTemplate, template_id)
    if not item:
        raise HTTPException(404, "Template not found")
    name = str(payload.get("name", item.name)).strip()[:120]
    tasks = payload.get("tasks", item.tasks_json)
    if not name or not isinstance(tasks, list) or not tasks:
        raise HTTPException(422, "name and a non-empty tasks list are required")
    duplicate = db.query(OnboardingTemplate).filter(OnboardingTemplate.name == name, OnboardingTemplate.id != item.id).first()
    if duplicate:
        raise HTTPException(409, "Template already exists")
    normalized = []
    for task in tasks:
        title = str(task.get("title", "")).strip()[:200] if isinstance(task, dict) else ""
        if not title:
            raise HTTPException(422, "every template task requires a title")
        normalized.append({"title": title, "category": str(task.get("category", "General"))[:50], "notes": str(task.get("notes", ""))[:2000] or None})
    next_version = (db.query(OnboardingTemplateVersion).filter(OnboardingTemplateVersion.template_id == item.id).count() + 1)
    db.add(OnboardingTemplateVersion(template_id=item.id, version=next_version, name=name, tasks_json=normalized))
    item.name = name; item.tasks_json = normalized
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="onboarding.template_updated", table_affected="onboarding_templates", details={"templateId": item.id, "taskCount": len(normalized)}))
    db.commit(); db.refresh(item)
    return _template_out(item)


@router.get("/templates/{template_id}/versions")
def list_template_versions(template_id: int, _: User = Depends(require_permission("users:read")), db: Session = Depends(get_db)):
    if not db.get(OnboardingTemplate, template_id):
        raise HTTPException(404, "Template not found")
    return [{"id": item.id, "templateId": item.template_id, "version": item.version, "name": item.name,
             "tasks": item.tasks_json, "createdAt": item.created_at.isoformat() if item.created_at else None}
            for item in db.query(OnboardingTemplateVersion).filter(OnboardingTemplateVersion.template_id == template_id).order_by(OnboardingTemplateVersion.version.desc()).all()]


def _serialize(task: OnboardingTask) -> dict:
    return {"id": task.id, "userId": task.user_id, "title": task.title,
            "category": task.category, "status": task.status,
            "dueDate": task.due_date.isoformat() if task.due_date else None,
            "notes": task.notes, "completedAt": task.completed_at.isoformat() if task.completed_at else None}


@router.get("/me")
def my_onboarding_tasks(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return [_serialize(task) for task in db.query(OnboardingTask).filter(OnboardingTask.user_id == user.id).order_by(OnboardingTask.id).all()]


@router.patch("/me/{task_id}")
def update_my_task(task_id: int, payload: dict, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    task = db.query(OnboardingTask).filter(OnboardingTask.id == task_id, OnboardingTask.user_id == user.id).first()
    if not task:
        raise HTTPException(404, "Onboarding task not found")
    status = payload.get("status")
    if status not in {"Pending", "In Progress", "Completed"}:
        raise HTTPException(400, "status must be Pending, In Progress, or Completed")
    task.status = status
    task.completed_at = datetime.utcnow() if status == "Completed" else None
    db.add(AuditLog(user_id=user.id, user_name=f"{user.first_name} {user.last_name}", user_role=user.role,
                    action="onboarding.task_updated", table_affected="onboarding_tasks",
                    details={"taskId": task.id, "status": status}))
    db.commit()
    return _serialize(task)


@router.get("")
def list_onboarding_tasks(user_id: int | None = None, manager: User = Depends(require_permission("users:read")), db: Session = Depends(get_db)):
    query = db.query(OnboardingTask)
    if user_id is not None:
        target = db.get(User, user_id)
        if not target or (manager.role == "Manager" and target.department != manager.department):
            raise HTTPException(403, "You cannot access this employee's onboarding tasks")
        query = query.filter(OnboardingTask.user_id == user_id)
    elif manager.role == "Manager":
        ids = [row.id for row in db.query(User.id).filter(User.department == manager.department).all()]
        query = query.filter(OnboardingTask.user_id.in_(ids))
    return [_serialize(task) for task in query.order_by(OnboardingTask.id).all()]


@router.get("/summary")
def onboarding_summary(user_id: int, manager: User = Depends(require_permission("users:read")), db: Session = Depends(get_db)):
    target = db.get(User, user_id)
    if not target or (manager.role == "Manager" and target.department != manager.department):
        raise HTTPException(403, "You cannot access this employee's onboarding summary")
    tasks = db.query(OnboardingTask).filter(OnboardingTask.user_id == user_id).all()
    today = date.today()
    counts = {status: sum(1 for task in tasks if task.status == status)
              for status in ("Pending", "In Progress", "Completed")}
    overdue = sum(1 for task in tasks if task.status != "Completed" and task.due_date and task.due_date < today)
    total = len(tasks)
    completed = counts["Completed"]
    return {"userId": user_id, "total": total, "pending": counts["Pending"],
            "inProgress": counts["In Progress"], "completed": completed, "overdue": overdue,
            "completionPercent": round((completed / total) * 100, 2) if total else 0}


@router.post("")
def create_onboarding_task(payload: dict, admin: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    user_id = int(payload.get("userId"))
    if not db.get(User, user_id):
        raise HTTPException(404, "User not found")
    task = OnboardingTask(user_id=user_id, title=str(payload.get("title", "")).strip()[:200],
                          category=str(payload.get("category", "General"))[:50],
                          due_date=date.fromisoformat(payload["dueDate"]) if payload.get("dueDate") else None,
                          notes=str(payload.get("notes", ""))[:2000] or None)
    if not task.title:
        raise HTTPException(400, "title is required")
    db.add(task)
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="onboarding.task_created", table_affected="onboarding_tasks", details={"userId": user_id}))
    db.commit(); db.refresh(task)
    return _serialize(task)
