using Microsoft.AspNetCore.Mvc;

namespace EmployeeManagment.Frontend.Controllers
{
    public class AuthController : Controller
    {
        public IActionResult Login()
        {
            // Redirect to the static login.html page
            return Redirect("/login.html");
        }

        public IActionResult Dashboard()
        {
            // Redirect to the static dashboard page
            return Redirect("/index.html");
        }

        public IActionResult Users()
        {
            // Redirect to the static users page
            return Redirect("/users.html");
        }

        public IActionResult Employees()
        {
            // Redirect to the static employees page
            return Redirect("/employees.html");
        }
    }
}
